import type { Redis } from "ioredis";
import type { DataSource } from "typeorm";
import type { z } from "zod";
import { AppError } from "../../common/errors/app-error";
import type { AiService } from "../ai/ai.service";
import type { FetchService } from "./fetch.service";
import { cursorSchema, POSTED_WITHIN_DAYS, type JobDto, type listJobsSchema } from "./jobs.schema";
import { requireConfirmedProfile, statusKeys } from "./refresh.service";

export type JobRow = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  work_mode: JobDto["workMode"];
  posted_at: Date | null;
  description: string;
  possible_duplicate_of: string | null;
  score: number | null;
  kind: "ai" | "basic" | null;
  reason: string | null;
  matched_skills: string[] | null;
  missing_skills: string[] | null;
  sources: JobDto["sources"];
};

export const JOB_COLUMNS = `j.id, j.title, j.company, j.location, j.work_mode, j.posted_at, j.description, j.possible_duplicate_of,
  s.score, s.kind, s.reason, s.matched_skills, s.missing_skills,
  (SELECT COALESCE(json_agg(json_build_object('platform', x.platform, 'url', x.url) ORDER BY x.platform), '[]')
     FROM job_sources x WHERE x.job_id = j.id) AS sources`;

/** The most recent score for a user, whatever the profile version. $1 is the user id. */
export const LATEST_SCORE = `LEFT JOIN LATERAL (
  SELECT * FROM job_scores WHERE user_id = $1 AND job_id = j.id ORDER BY profile_version DESC LIMIT 1) s ON true`;

export function toJobDto(row: JobRow): JobDto {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    workMode: row.work_mode,
    postedAt: row.posted_at?.toISOString() ?? null,
    description: row.description,
    score: row.kind ? { value: row.score!, kind: row.kind, reason: row.reason! } : null,
    matchedSkills: row.matched_skills ?? [],
    missingSkills: row.missing_skills ?? [],
    possibleDuplicateOf: row.possible_duplicate_of ?? undefined,
    sources: row.sources,
  };
}

const likeEscape = (value: string) => value.replace(/[\\%_]/g, "\\$&");

function decodeCursor(cursor: string, sort: "best" | "newest") {
  try {
    const parsed = cursorSchema.parse(JSON.parse(Buffer.from(cursor, "base64url").toString()));
    if (parsed.sort === sort && typeof parsed.value === (sort === "best" ? "number" : "string")) return parsed;
  } catch {
    // reported below
  }
  throw new AppError(400, "INVALID_CURSOR", "This page link is no longer valid");
}

export class JobsService {
  constructor(
    private readonly db: DataSource,
    private readonly redis: Redis,
    private readonly fetcher: FetchService,
    private readonly ai: AiService,
  ) {}

  async list(userId: string, query: z.output<typeof listJobsSchema>) {
    const profile = await requireConfirmedProfile(this.db, userId);
    const params: unknown[] = [userId, profile.profileVersion];
    const param = (value: unknown) => `$${params.push(value)}`;
    // Values only ever travel as parameters; the SQL text is built from constants.
    const where = [
      "NOT s.hidden",
      "NOT EXISTS (SELECT 1 FROM user_jobs u WHERE u.user_id = $1 AND u.job_id = j.id)",
    ];
    if (query.search) {
      const p = param(`%${likeEscape(query.search)}%`);
      where.push(`(j.title ILIKE ${p} OR j.company ILIKE ${p})`);
    }
    if (query.location.length) where.push(`j.location ILIKE ANY(${param(query.location.map((l) => `%${likeEscape(l)}%`))})`);
    if (query.workMode.length) where.push(`j.work_mode = ANY(${param(query.workMode)})`);
    if (query.source.length) {
      where.push(`EXISTS (SELECT 1 FROM job_sources f WHERE f.job_id = j.id AND lower(f.platform) = ANY(${param(query.source)}))`);
    }
    if (query.postedWithin) {
      where.push(`j.posted_at > now() - make_interval(days => ${param(POSTED_WITHIN_DAYS[query.postedWithin])})`);
    }

    const sortExpression = query.sort === "best" ? "s.score" : "COALESCE(j.posted_at, j.created_at)";
    if (query.cursor) {
      // Keyset pagination: stable even while new jobs arrive.
      const cursor = decodeCursor(query.cursor, query.sort);
      const cast = query.sort === "best" ? "int" : "timestamptz";
      where.push(`(${sortExpression}, j.id) < (${param(cursor.value)}::${cast}, ${param(cursor.id)}::uuid)`);
    }

    const rows: (JobRow & { sort_value: number | string })[] = await this.db.query(
      `SELECT ${JOB_COLUMNS}, ${query.sort === "best" ? "s.score::int" : `(${sortExpression})::text`} AS sort_value
       FROM jobs j JOIN job_scores s ON s.job_id = j.id AND s.user_id = $1 AND s.profile_version = $2
       WHERE ${where.join(" AND ")}
       ORDER BY ${sortExpression} DESC, j.id DESC
       LIMIT ${param(query.limit + 1)}`,
      params,
    );

    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    const nextCursor =
      rows.length > query.limit && last
        ? Buffer.from(JSON.stringify({ sort: query.sort, value: last.sort_value, id: last.id })).toString("base64url")
        : null;

    const keys = statusKeys(userId);
    const [lastUpdatedAt, failed, usage, aiUsage, aiLimitReached] = await Promise.all([
      this.redis.get(keys.lastUpdated),
      this.redis.exists(keys.failed),
      this.fetcher.usage(),
      this.ai.usage(),
      this.ai.limitReached(),
    ]);
    return {
      items: page.map(toJobDto),
      nextCursor,
      meta: { lastUpdatedAt, usage, aiUsage, aiLimitReached, lastFetchFailed: failed === 1 },
    };
  }

  /** Only jobs that are linked to this user, so ids can't be used to browse others' results. */
  async get(userId: string, id: string) {
    const [row]: JobRow[] = await this.db.query(
      `SELECT ${JOB_COLUMNS} FROM jobs j ${LATEST_SCORE}
       WHERE j.id = $2 AND (s.job_id IS NOT NULL OR EXISTS (SELECT 1 FROM user_jobs u WHERE u.user_id = $1 AND u.job_id = j.id))`,
      [userId, id],
    );
    if (!row) throw new AppError(404, "JOB_NOT_FOUND", "Job not found");
    return toJobDto(row);
  }
}
