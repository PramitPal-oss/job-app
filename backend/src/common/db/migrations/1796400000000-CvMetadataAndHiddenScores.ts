import type { MigrationInterface, QueryRunner } from "typeorm";

export class CvMetadataAndHiddenScores1796400000000 implements MigrationInterface {
  name = "CvMetadataAndHiddenScores1796400000000";

  async up(q: QueryRunner): Promise<void> {
    // Only the upload time: the file, its name and its text are never stored.
    await q.query(`ALTER TABLE profiles ADD cv_uploaded_at timestamptz`);
    // Hide irrelevant or excluded jobs without throwing away a paid-for AI score.
    await q.query(`ALTER TABLE job_scores ADD hidden boolean NOT NULL DEFAULT false`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE job_scores DROP COLUMN hidden`);
    await q.query(`ALTER TABLE profiles DROP COLUMN cv_uploaded_at`);
  }
}
