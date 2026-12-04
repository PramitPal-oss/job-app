import type { MigrationInterface, QueryRunner } from "typeorm";

export class ScoreFactors1796450000000 implements MigrationInterface {
  name = "ScoreFactors1796450000000";

  async up(q: QueryRunner): Promise<void> {
    // Point-by-point explanation of a basic score. Existing rows fill in at the next re-score.
    await q.query(`ALTER TABLE job_scores ADD factors jsonb NOT NULL DEFAULT '[]'`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE job_scores DROP COLUMN factors`);
  }
}
