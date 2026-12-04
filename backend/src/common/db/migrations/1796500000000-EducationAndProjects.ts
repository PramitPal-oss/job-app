import type { MigrationInterface, QueryRunner } from "typeorm";

export class EducationAndProjects1796500000000 implements MigrationInterface {
  name = "EducationAndProjects1796500000000";

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE profiles ADD education jsonb NOT NULL DEFAULT '[]'`);
    await q.query(`ALTER TABLE profiles ADD projects jsonb NOT NULL DEFAULT '[]'`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE profiles DROP COLUMN projects`);
    await q.query(`ALTER TABLE profiles DROP COLUMN education`);
  }
}
