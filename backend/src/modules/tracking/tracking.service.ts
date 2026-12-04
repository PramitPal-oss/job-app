import type { DataSource } from "typeorm";
import { JOB_COLUMNS, LATEST_SCORE, toJobDto, type JobRow, type JobsService } from "../jobs/jobs.service";
import { UserJob, type UserJobStatus } from "./entities/user-job.entity";

export class TrackingService {
  constructor(
    private readonly db: DataSource,
    private readonly jobs: JobsService,
  ) {}

  async mark(userId: string, jobId: string, status: UserJobStatus) {
    await this.jobs.get(userId, jobId); // 404 unless the job belongs to this user's results
    await this.db.getRepository(UserJob).upsert({ userId, jobId, status, markedAt: new Date() }, ["userId", "jobId"]);
  }

  /** Undo: safe to call twice. */
  async clear(userId: string, jobId: string) {
    await this.db.getRepository(UserJob).delete({ userId, jobId });
  }

  async list(userId: string, status: UserJobStatus) {
    const rows: (JobRow & { marked_at: Date })[] = await this.db.query(
      `SELECT ${JOB_COLUMNS}, t.marked_at FROM user_jobs t JOIN jobs j ON j.id = t.job_id ${LATEST_SCORE}
       WHERE t.user_id = $1 AND t.status = $2 ORDER BY t.marked_at DESC, j.id LIMIT 500`,
      [userId, status],
    );
    return rows.map((row) => ({ ...toJobDto(row), markedAt: row.marked_at.toISOString() }));
  }
}
