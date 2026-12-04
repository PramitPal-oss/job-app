import type { DataSource } from "typeorm";

export type Provider = "jsearch" | "gemini" | "gemini-embed";

export const monthPeriod = (now = new Date()) => now.toISOString().slice(0, 7);
export const dayPeriod = (now = new Date()) => now.toISOString().slice(0, 10);

/** Provider limits belong to our one API key, so usage is summed across all users. */
export class QuotaService {
  constructor(private readonly db: DataSource) {}

  async used(provider: Provider, period: string): Promise<number> {
    const [row] = await this.db.query(
      `SELECT COALESCE(SUM(count), 0)::int AS used FROM api_usage WHERE provider = $1 AND period = $2`,
      [provider, period],
    );
    return row.used;
  }

  /**
   * Reserves one request BEFORE it is made (failed calls usually count too).
   * The advisory lock makes check-and-increment atomic across processes.
   */
  async tryConsume(userId: string, provider: Provider, period: string, limit: number): Promise<boolean> {
    return this.db.transaction(async (m) => {
      await m.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`quota:${provider}`]);
      const [row] = await m.query(
        `SELECT COALESCE(SUM(count), 0)::int AS used FROM api_usage WHERE provider = $1 AND period = $2`,
        [provider, period],
      );
      if (row.used >= limit) return false;
      await m.query(
        `INSERT INTO api_usage (user_id, provider, period, count) VALUES ($1, $2, $3, 1)
         ON CONFLICT (user_id, provider, period) DO UPDATE SET count = api_usage.count + 1`,
        [userId, provider, period],
      );
      return true;
    });
  }
}
