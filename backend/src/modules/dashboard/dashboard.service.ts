import type { DataSource } from "typeorm";
import type { FetchService } from "../jobs/fetch.service";
import { JOB_COLUMNS, toJobDto, type JobRow } from "../jobs/jobs.service";
import { requireConfirmedProfile } from "../jobs/refresh.service";
import { marketSkills } from "../suggestions/market-skills";
import type { DashboardDto } from "./dashboard.schema";

export const STRONG_SCORE = 75;
const WEEKS = 8;
/** The app is India-only, so a week starts on Monday in India. */
const ZONE = "Asia/Kolkata";

/** Every job found for this user at the current profile version. $1 user, $2 version. */
const FOUND = "FROM jobs j JOIN job_scores s ON s.job_id = j.id AND s.user_id = $1 AND s.profile_version = $2 AND NOT s.hidden";
const OPEN = "NOT EXISTS (SELECT 1 FROM user_jobs u WHERE u.user_id = $1 AND u.job_id = j.id)";
const THIS_WEEK = `(date_trunc('week', now() AT TIME ZONE '${ZONE}') AT TIME ZONE '${ZONE}')`;
const weekOf = (column: string) => `date_trunc('week', ${column} AT TIME ZONE '${ZONE}')`;

/** Everything here is counted from saved data: no job search or AI request is made. */
export class DashboardService {
  constructor(
    private readonly db: DataSource,
    private readonly fetcher: FetchService,
  ) {}

  async get(userId: string): Promise<DashboardDto> {
    const profile = await requireConfirmedProfile(this.db, userId);
    const mine = [userId, profile.profileVersion];

    const [weeks, [totals], top, cities, sources, missing, usage] = await Promise.all([
      this.db.query(
        `WITH w AS (SELECT generate_series(${weekOf("now()")} - interval '${WEEKS - 1} weeks', ${weekOf("now()")}, interval '1 week') AS start)
         SELECT to_char(w.start, 'YYYY-MM-DD') AS start,
           (SELECT count(*)::int ${FOUND} WHERE ${weekOf("j.created_at")} = w.start) AS found,
           (SELECT count(*)::int FROM user_jobs u WHERE u.user_id = $1 AND u.status = 'applied' AND ${weekOf("u.marked_at")} = w.start) AS applied
         FROM w ORDER BY w.start`,
        mine,
      ) as Promise<DashboardDto["weeks"]>,
      this.db.query(
        `SELECT count(*)::int AS total,
           count(*) FILTER (WHERE s.kind = 'ai')::int AS ai,
           round(avg(s.score))::int AS average,
           round(avg(s.score) FILTER (WHERE j.created_at < ${THIS_WEEK}))::int AS previous,
           count(*) FILTER (WHERE j.created_at < ${THIS_WEEK})::int AS earlier,
           count(*) FILTER (WHERE s.score < 50)::int AS below50,
           count(*) FILTER (WHERE s.score >= 50 AND s.score < ${STRONG_SCORE})::int AS from50,
           count(*) FILTER (WHERE s.score >= ${STRONG_SCORE})::int AS from75,
           count(*) FILTER (WHERE s.score >= ${STRONG_SCORE} AND ${OPEN})::int AS strong,
           (SELECT count(*)::int FROM user_jobs u WHERE u.user_id = $1 AND u.status = 'applied') AS applied
         ${FOUND}`,
        mine,
      ),
      this.db.query(
        `SELECT ${JOB_COLUMNS} ${FOUND} WHERE s.score >= ${STRONG_SCORE} AND ${OPEN} ORDER BY s.score DESC, j.created_at DESC, j.id LIMIT 5`,
        mine,
      ) as Promise<JobRow[]>,
      this.db.query(
        `SELECT min(trim(split_part(j.location, ',', 1))) AS label, count(*)::int AS count ${FOUND}
         WHERE trim(split_part(j.location, ',', 1)) <> ''
         GROUP BY lower(trim(split_part(j.location, ',', 1))) ORDER BY count DESC, label LIMIT 5`,
        mine,
      ) as Promise<DashboardDto["cities"]>,
      this.db.query(
        `SELECT min(o.platform) AS label, count(DISTINCT j.id)::int AS count ${FOUND} JOIN job_sources o ON o.job_id = j.id
         GROUP BY lower(o.platform) ORDER BY count DESC, label LIMIT 5`,
        mine,
      ) as Promise<DashboardDto["sources"]>,
      this.db.query(`SELECT s.missing_skills AS missing ${FOUND} WHERE s.kind = 'ai'`, mine) as Promise<{ missing: string[] }[]>,
      this.fetcher.usage(),
    ]);

    const now = new Date();
    return {
      weeks,
      firstWeek: totals.earlier === 0,
      totalJobs: totals.total,
      aiScored: totals.ai,
      average: totals.average,
      averagePreviously: totals.previous,
      appliedTotal: totals.applied,
      strong: { minScore: STRONG_SCORE, count: totals.strong, top: top.map(toJobDto) },
      spread: { below50: totals.below50, from50: totals.from50, from75: totals.from75 },
      missingSkills: marketSkills(missing.map((m) => m.missing), profile.skills, 6).map((m) => ({ label: m.skill, count: m.count })),
      cities,
      sources,
      searches: { ...usage, resetsOn: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10) },
    };
  }
}
