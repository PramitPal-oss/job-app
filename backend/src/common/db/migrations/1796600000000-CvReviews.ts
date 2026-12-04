import type { MigrationInterface, QueryRunner } from "typeorm";

export class CvReviews1796600000000 implements MigrationInterface {
  name = "CvReviews1796600000000";

  async up(q: QueryRunner) {
    await q.query(`CREATE TABLE "cv_reviews" (
      "user_id" uuid NOT NULL,
      "data" jsonb NOT NULL,
      "reviewed_at" timestamptz NOT NULL,
      CONSTRAINT "pk_cv_reviews" PRIMARY KEY ("user_id"),
      CONSTRAINT "fk_cv_reviews_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
    )`);
  }

  async down(q: QueryRunner) {
    await q.query(`DROP TABLE "cv_reviews"`);
  }
}
