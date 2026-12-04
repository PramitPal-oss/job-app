import type { Redis } from "ioredis";
import type { DataSource } from "typeorm";
import type { Logger } from "../../common/logger/logger";
import { Preference } from "../preferences/entities/preference.entity";
import { Profile } from "../profile/entities/profile.entity";
import { monthPeriod, type QuotaService } from "../search/quota.service";
import type { IngestService } from "./ingest.service";
import type { JobProvider, SearchQuery } from "./providers/job-provider";

export type FetchOptions = { monthlyLimit: number; pagesPerQuery: number; maxQueries: number };
export type FetchResult = { requests: number; newJobs: number; failed: boolean; limitReached: boolean };

/**
 * Every title x location pair, ordered so that the first few already cover every title:
 * all titles in the first city, then all titles in the second, and so on.
 */
export function buildQueries(titles: string[], locations: string[]): SearchQuery[] {
  const places = locations.length ? locations : [null];
  return places.flatMap((location) => titles.map((title) => ({ title, location })));
}

/** The next `max` queries from `offset`, wrapping around. */
export function takeFrom<T>(queries: T[], offset: number, max: number): T[] {
  return Array.from({ length: Math.min(max, queries.length) }, (_, i) => queries[(offset + i) % queries.length]!);
}

export class FetchService {
  constructor(
    private readonly db: DataSource,
    private readonly providers: JobProvider[],
    private readonly quota: QuotaService,
    private readonly redis: Redis,
    private readonly ingest: IngestService,
    private readonly logger: Logger,
    readonly options: FetchOptions,
  ) {}

  async usage() {
    return { used: await this.quota.used("jsearch", monthPeriod()), limit: this.options.monthlyLimit };
  }

  private async queries(userId: string) {
    const prefs = await this.db.getRepository(Preference).findOneBy({ userId });
    const profile = await this.db.getRepository(Profile).findOneBy({ userId });
    const titles = prefs?.titles.length ? prefs.titles : (profile?.titles ?? []);
    return buildQueries(titles, prefs?.locations ?? []);
  }

  /** The most searches the next refresh can spend, so the screen can say before the button is pressed. */
  async nextCost(userId: string) {
    const count = Math.min((await this.queries(userId)).length, this.options.maxQueries) * this.options.pagesPerQuery;
    const { used, limit } = await this.usage();
    return Math.max(0, Math.min(count, limit - used));
  }

  async run(userId: string): Promise<FetchResult> {
    const all = await this.queries(userId);
    // Continue where the last refresh stopped, so no combination is skipped for good.
    const offsetKey = `jobs:offset:${userId}`;
    const offset = Number(await this.redis.get(offsetKey)) || 0;
    const queries = takeFrom(all, offset, this.options.maxQueries);
    let done = 0;
    const advance = () => this.redis.set(offsetKey, all.length ? (offset + done) % all.length : 0);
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
            await advance();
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
            // Don't burn quota on a provider that is erroring. The failed query is retried next time.
            await advance();
            return result;
          }
          if (!cursor) break;
        }
        done += 1;
      }
    }
    await advance();
    return result;
  }
}
