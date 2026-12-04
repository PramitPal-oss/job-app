import type { MigrationInterface, QueryRunner } from "typeorm";

export class HeadlineTopSkillsNotice1796550000000 implements MigrationInterface {
  name = "HeadlineTopSkillsNotice1796550000000";

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE profiles ADD headline text`);
    await q.query(`ALTER TABLE profiles ADD top_skills text[] NOT NULL DEFAULT '{}'`);
    await q.query(`ALTER TABLE preferences ADD notice_period text`);
    await q.query(`ALTER TABLE preferences ADD CONSTRAINT chk_preferences_notice CHECK (notice_period IN ('immediate', '15', '30', '60', '90'))`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE preferences DROP CONSTRAINT chk_preferences_notice`);
    await q.query(`ALTER TABLE preferences DROP COLUMN notice_period`);
    await q.query(`ALTER TABLE profiles DROP COLUMN top_skills`);
    await q.query(`ALTER TABLE profiles DROP COLUMN headline`);
  }
}
