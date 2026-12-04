import type { Redis } from "ioredis";
import type { DataSource } from "typeorm";
import type { z } from "zod";
import { AppError } from "../../common/errors/app-error";
import type { AiService } from "../ai/ai.service";
import type { FetchService } from "./fetch.service";
import { cursorSchema, POSTED_WITHIN_DAYS, type JobDto, type jobFiltersSchema, type listJobsSchema } from "./jobs.schema";
import { Profile } from "../profile/entities/profile.entity";
import { requireConfirmedProfile, statusKeys } from "./refresh.service";

export type JobRow = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  work_mode: JobDto["workMode"];
  posted_at: Date | null;
  created_at: Date;
  description: string;
  possible_duplicate_of: string | null;
  score: number | null;
  kind: "ai" | "basic" | null;
  reason: string | null;
  matched_skills: string[] | null;
  missing_skills: string[] | null;
  factors: JobDto["scoreFactors"] | null;
  sources: JobDto["sources"];
};

/** Many listings arrive without a posting date: then the day we first saw them stands in. */
const EFFECTIVE_DATE = "COALESCE(j.posted_at, j.created_at)";

export const JOB_COLUMNS = `j.id, j.title, j.company, j.location, j.work_mode, j.posted_at, j.created_at, j.description, j.possible_duplicate_of,
  s.score, s.kind, s.reason, s.matched_skills, s.missing_skills, s.factors,
  (SELECT COALESCE(json_agg(json_build_object('platform', x.platform, 'url', x.url) ORDER BY x.platform), '[]')
     FROM job_sources x WHERE x.job_id = j.id) AS sources`;

/** The most recent score for a user, whatever the profile version. $1 is the user id. */
export const LATEST_SCORE = `LEFT JOIN LATERAL (
  SELECT * FROM job_scores WHERE user_id = $1 AND job_id = j.id ORDER BY profile_version DESC LIMIT 1) s ON true`;

/** Two publisher names can point at the same page; show that link once. */
const uniqueByUrl = (sources: JobDto["sources"]) => [...new Map(sources.map((s) => [s.url, s])).values()];

export function toJobDto(row: JobRow): JobDto {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    workMode: row.work_mode,
    postedAt: row.posted_at?.toISOString() ?? null,
    firstSeenAt: row.created_at.toISOString(),
    description: row.description,
    score: row.kind ? { value: row.score!, kind: row.kind, reason: row.reason! } : null,
    matchedSkills: row.matched_skills ?? [],
    missingSkills: row.missing_skills ?? [],
    scoreFactors: row.factors ?? [],
    possibleDuplicateOf: row.possible_duplicate_of ?? undefined,
    sources: uniqueByUrl(row.sources),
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

type Filters = z.output<typeof jobFiltersSchema>;
type Facet = "location" | "workMode" | "source";

/** Jobs in the user's list: current profile version, not hidden, not applied or dismissed. */
const LIST_FROM = "FROM jobs j JOIN job_scores s ON s.job_id = j.id AND s.user_id = $1 AND s.profile_version = $2";

/** Builds WHERE for the list. `skip` leaves one filter out, to count that filter's own options. */
function listWhere(userId: string, profileVersion: number, filters: Filters, skip?: Facet) {
  const params: unknown[] = [userId, profileVersion];
  const param = (value: unknown) => `$${params.push(value)}`;
  // Values only ever travel as parameters; the SQL text is built from constants.
  const where = [
    "NOT s.hidden",
    "NOT EXISTS (SELECT 1 FROM user_jobs u WHERE u.user_id = $1 AND u.job_id = j.id)",
  ];
  if (filters.search) {
    const p = param(`%${likeEscape(filters.search)}%`);
    // The description is where skills are named.
    where.push(`(j.title ILIKE ${p} OR j.company ILIKE ${p} OR j.description ILIKE ${p})`);
  }
  if (skip !== "location" && filters.location.length) {
    where.push(`j.location ILIKE ANY(${param(filters.location.map((l) => `%${likeEscape(l)}%`))})`);
  }
  if (skip !== "workMode" && filters.workMode.length) where.push(`j.work_mode = ANY(${param(filters.workMode)})`);
  if (skip !== "source" && filters.source.length) {
    where.push(`EXISTS (SELECT 1 FROM job_sources f WHERE f.job_id = j.id AND lower(f.platform) = ANY(${param(filters.source)}))`);
  }
  if (filters.postedWithin) {
    where.push(`${EFFECTIVE_DATE} > now() - make_interval(days => ${param(POSTED_WITHIN_DAYS[filters.postedWithin])})`);
  }
  return { where, params, param };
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
    const { where, params, param } = listWhere(userId, profile.profileVersion, query);
    // Counted before the cursor is added, so the total doesn't shrink from page to page.
    const total = await this.count(where, params);

    const sortExpression = query.sort === "best" ? "s.score" : EFFECTIVE_DATE;
    if (query.cursor) {
      // Keyset pagination: stable even while new jobs arrive.
      const cursor = decodeCursor(query.cursor, query.sort);
      const cast = query.sort === "best" ? "int" : "timestamptz";
      where.push(`(${sortExpression}, j.id) < (${param(cursor.value)}::${cast}, ${param(cursor.id)}::uuid)`);
    }

    const rows: (JobRow & { sort_value: number | string })[] = await this.db.query(
      `SELECT ${JOB_COLUMNS}, ${query.sort === "best" ? "s.score::int" : `(${sortExpression})::text`} AS sort_value
       ${LIST_FROM}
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
    const [lastUpdatedAt, failed, running, usage, aiUsage, aiLimitReached, refreshCost] = await Promise.all([
      this.redis.get(keys.lastUpdated),
      this.redis.exists(keys.failed),
      this.redis.exists(keys.running),
      this.fetcher.usage(),
      this.ai.usage(),
      this.ai.limitReached(),
      this.fetcher.nextCost(userId),
    ]);
    return {
      items: page.map(toJobDto),
      nextCursor,
      meta: { total, lastUpdatedAt, usage, aiUsage, aiLimitReached, lastFetchFailed: failed === 1, refreshing: running === 1, refreshCost },
    };
  }

  private async count(where: string[], params: unknown[]): Promise<number> {
    const [row] = await this.db.query(`SELECT count(*)::int AS n ${LIST_FROM} WHERE ${where.join(" AND ")}`, params);
    return row.n;
  }

  /** Numbers for the navigation. Zero jobs until the profile is confirmed. */
  async counts(userId: string) {
    const profile = await this.db.getRepository(Profile).findOneBy({ userId });
    let jobs = 0;
    if (profile?.confirmedAt) {
      const { where, params } = listWhere(userId, profile.profileVersion, { location: [], workMode: [], source: [] });
      jobs = await this.count(where, params);
    }
    const [tracked] = await this.db.query(
      `SELECT count(*) FILTER (WHERE status = 'applied')::int AS applied,
              count(*) FILTER (WHERE status = 'dismissed')::int AS dismissed
       FROM user_jobs WHERE user_id = $1`,
      [userId],
    );
    return { jobs, applied: tracked.applied as number, dismissed: tracked.dismissed as number };
  }

  /** Filter options with counts. Each group ignores its own selection, so other choices stay visible. */
  async facets(userId: string, filters: Filters) {
    const profile = await requireConfirmedProfile(this.db, userId);
    const group = async (skip: Facet, value: string, join = "") => {
      const { where, params } = listWhere(userId, profile.profileVersion, filters, skip);
      const rows: { value: string; count: number }[] = await this.db.query(
        `SELECT min(${value}) AS value, count(DISTINCT j.id)::int AS count ${LIST_FROM} ${join}
         WHERE ${where.join(" AND ")} AND ${value} <> ''
         GROUP BY lower(${value}) ORDER BY count DESC, value LIMIT 30`,
        params,
      );
      return rows;
    };
    const all = listWhere(userId, profile.profileVersion, filters);
    const [total, locations, workModes, sources] = await Promise.all([
      this.count(all.where, all.params),
      group("location", "trim(split_part(j.location, ',', 1))"),
      group("workMode", "j.work_mode"),
      group("source", "o.platform", "JOIN job_sources o ON o.job_id = j.id"),
    ]);
    return { total, locations, workModes, sources };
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
