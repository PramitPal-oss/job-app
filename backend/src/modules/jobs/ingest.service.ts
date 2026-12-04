import type { DataSource, EntityManager } from "typeorm";
import { compareKeys, normalizedKey, normalizeCompany } from "./dedupe";
import { JobSource } from "./entities/job-source.entity";
import { Job } from "./entities/job.entity";
import type { ProviderJob } from "./providers/job-provider";

const likeEscape = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export class IngestService {
  constructor(private readonly db: DataSource) {}

  /** Returns the number of new jobs. */
  async save(jobs: ProviderJob[]) {
    let created = 0;
    for (const job of jobs) {
      await this.db.transaction(async (m) => {
        // Two users' refreshes may see the same company at once: serialise per company.
        await m.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`ingest:${normalizeCompany(job.company)}`]);
        if (await this.saveOne(m, job)) created += 1;
      });
    }
    return created;
  }

  private async saveOne(m: EntityManager, input: ProviderJob) {
    // 1. Same listing seen before: (platform, external_id).
    let jobId: string | null = null;
    for (const { platform, externalId } of input.sources) {
      const found = await m.findOneBy(JobSource, { platform, externalId });
      if (found) {
        jobId = found.jobId;
        break;
      }
    }

    // 2. Same job from elsewhere: normalized company + title + location.
    const key = normalizedKey(input.company, input.title, input.location);
    let possibleDuplicateOf: string | null = null;
    if (!jobId) {
      const candidates: { id: string; key: string }[] = await m.query(
        `SELECT id, normalized_key AS key FROM jobs WHERE normalized_key LIKE $1 ORDER BY created_at`,
        [`${likeEscape(normalizeCompany(input.company))}|%`],
      );
      jobId = candidates.find((c) => compareKeys(key, c.key) === "same")?.id ?? null;
      if (!jobId) possibleDuplicateOf = candidates.find((c) => compareKeys(key, c.key) === "possible")?.id ?? null;
    }

    const isNew = !jobId;
    if (!jobId) {
      const { sources: _, ...fields } = input;
      jobId = (await m.save(Job, { ...fields, normalizedKey: key, possibleDuplicateOf })).id;
    }
    for (const source of input.sources) {
      await m.createQueryBuilder().insert().into(JobSource).values({ ...source, jobId }).orIgnore().execute();
    }
    return isNew;
  }
}
