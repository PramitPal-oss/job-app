import type { DataSource } from "typeorm";
import type { Logger } from "../../common/logger/logger";
import { Preference } from "../preferences/entities/preference.entity";
import { Profile } from "../profile/entities/profile.entity";
import { monthPeriod, type QuotaService } from "../search/quota.service";
import type { IngestService } from "./ingest.service";
import type { JobProvider, SearchQuery } from "./providers/job-provider";

export type FetchOptions = { monthlyLimit: number; pagesPerQuery: number; maxQueries: number };
export type FetchResult = { requests: number; newJobs: number; failed: boolean; limitReached: boolean };

/** titles x locations, capped. */
export function buildQueries(titles: string[], locations: string[], max: number): SearchQuery[] {
  const places = locations.length ? locations : [null];
  return titles.flatMap((title) => places.map((location) => ({ title, location }))).slice(0, max);
}

export class FetchService {
  constructor(
    private readonly db: DataSource,
    private readonly providers: JobProvider[],
    private readonly quota: QuotaService,
    private readonly ingest: IngestService,
    private readonly logger: Logger,
    readonly options: FetchOptions,
  ) {}

  async usage() {
    return { used: await this.quota.used("jsearch", monthPeriod()), limit: this.options.monthlyLimit };
  }

  async run(userId: string): Promise<FetchResult> {
    const prefs = await this.db.getRepository(Preference).findOneBy({ userId });
    const profile = await this.db.getRepository(Profile).findOneBy({ userId });
    const titles = prefs?.titles.length ? prefs.titles : (profile?.titles ?? []);
    const queries = buildQueries(titles, prefs?.locations ?? [], this.options.maxQueries);
    const result: FetchResult = { requests: 0, newJobs: 0, failed: false, limitReached: false };

    for (const provider of this.providers) {
      if (!provider.configured) {
        result.failed = true;
        continue;
      }
      for (const query of queries) {
        let cursor: string | null = null;
        for (let page = 0; page < this.options.pagesPerQuery; page++) {
          // Stop before the free limit. Saved jobs keep being served.
          if (!(await this.quota.tryConsume(userId, provider.name, monthPeriod(), this.options.monthlyLimit))) {
            result.limitReached = true;
            return result;
          }
          result.requests += 1;
          try {
            const found = await provider.searchPage(query, cursor);
            result.newJobs += await this.ingest.save(found.jobs);
            cursor = found.cursor;
          } catch (err) {
            this.logger.warn({ err, provider: provider.name }, "job search failed");
            result.failed = true;
            // Don't burn quota on a provider that is erroring.
            return result;
          }
          if (!cursor) break;
        }
      }
    }
    return result;
  }
}
