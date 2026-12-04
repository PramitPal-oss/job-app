import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DataSource } from "typeorm";
import { createDataSource } from "../../src/common/db/data-source";
import { Session } from "../../src/modules/auth/entities/session.entity";
import { JobSource } from "../../src/modules/jobs/entities/job-source.entity";
import { Job } from "../../src/modules/jobs/entities/job.entity";
import { Profile } from "../../src/modules/profile/entities/profile.entity";
import { UserJob } from "../../src/modules/tracking/entities/user-job.entity";
import { User } from "../../src/modules/users/entities/user.entity";

// A separate throwaway database, so tests never touch your development data.
const adminUrl = process.env.TEST_ADMIN_DATABASE_URL ?? "postgres://jobtracker:jobtracker@localhost:5432/postgres";
const testDb = "jobtracker_test";
const testUrl = Object.assign(new URL(adminUrl), { pathname: `/${testDb}` }).toString();

async function admin(sql: string) {
  const db = await new DataSource({ type: "postgres", url: adminUrl }).initialize();
  await db.query(sql).finally(() => db.destroy());
}

let db: DataSource;

beforeAll(async () => {
  await admin(`DROP DATABASE IF EXISTS ${testDb} WITH (FORCE)`);
  await admin(`CREATE DATABASE ${testDb}`);
  db = await createDataSource(testUrl).initialize();
  await db.runMigrations();
});

afterAll(async () => {
  await db?.destroy();
  await admin(`DROP DATABASE IF EXISTS ${testDb} WITH (FORCE)`);
});

const newJob = () => db.getRepository(Job).save({ title: "T", company: "C", description: "D", normalizedKey: "c|t" });

describe("schema", () => {
  it("matches the entities (no drift)", async () => {
    const diff = await db.driver.createSchemaBuilder().log();
    expect(diff.upQueries.map((q) => q.query)).toEqual([]);
  });

  it("rejects duplicate emails, sources and statuses", async () => {
    const user = await db.getRepository(User).save({ email: "a@example.com" });
    await expect(db.getRepository(User).insert({ email: "a@example.com" })).rejects.toThrow(/uq_users_email/);
    await expect(db.getRepository(User).insert({ email: "B@example.com" })).rejects.toThrow(/chk_users_email_lowercase/);

    const job = await newJob();
    const source = { jobId: job.id, platform: "p", externalId: "1", url: "https://example.invalid" };
    await db.getRepository(JobSource).insert({ ...source });
    await expect(db.getRepository(JobSource).insert({ ...source })).rejects.toThrow(/uq_job_sources/);

    await db.getRepository(UserJob).insert({ userId: user.id, jobId: job.id, status: "applied" });
    await expect(db.getRepository(UserJob).insert({ userId: user.id, jobId: job.id, status: "dismissed" })).rejects.toThrow(/pk_user_jobs/);
  });

  it("round-trips arrays and vectors", async () => {
    const user = await db.getRepository(User).save({ email: "v@example.com" });
    const embedding = Array.from({ length: 768 }, () => 0.5);
    await db.getRepository(Profile).insert({ userId: user.id, source: "manual", skills: ["C++", "a,b"], embedding });
    const saved = await db.getRepository(Profile).findOneByOrFail({ userId: user.id });
    expect(saved).toMatchObject({ skills: ["C++", "a,b"], workHistory: [], profileVersion: 1 });
    expect(saved.embedding).toEqual(embedding);
  });

  it("deletes a user's data with the user, but keeps shared jobs", async () => {
    const user = await db.getRepository(User).save({ email: "d@example.com" });
    const job = await newJob();
    await db.getRepository(Session).insert({ userId: user.id, refreshTokenHash: "h", familyId: user.id, expiresAt: new Date() });
    await db.getRepository(UserJob).insert({ userId: user.id, jobId: job.id, status: "applied" });

    await db.getRepository(User).delete({ id: user.id });

    expect(await db.getRepository(Session).countBy({ userId: user.id })).toBe(0);
    expect(await db.getRepository(UserJob).countBy({ userId: user.id })).toBe(0);
    expect(await db.getRepository(Job).countBy({ id: job.id })).toBe(1);
  });

  it("can revert and re-apply", async () => {
    for (let i = 0; i < db.migrations.length; i++) await db.undoLastMigration();
    expect(await db.query("SELECT to_regclass('public.users') AS t")).toEqual([{ t: null }]);
    await expect(db.runMigrations()).resolves.toHaveLength(db.migrations.length);
  });
});
