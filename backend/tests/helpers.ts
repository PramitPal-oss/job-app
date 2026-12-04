import { randomBytes, randomUUID } from "node:crypto";
import { Redis } from "ioredis";
import request from "supertest";
import { DataSource } from "typeorm";
import { createApp } from "../src/app";
import { parseEnv } from "../src/common/config/env";
import { createDataSource } from "../src/common/db/data-source";
import { createLogger } from "../src/common/logger/logger";
import { createServices, type Infrastructure } from "../src/container";
import type { AiClient, JsonRequest } from "../src/modules/ai/ai.client";
import type { JobProvider, ProviderJob, SearchPage } from "../src/modules/jobs/providers/job-provider";

export const ORIGIN = "http://localhost:3000";
const adminUrl = process.env.TEST_ADMIN_DATABASE_URL ?? "postgres://jobtracker:jobtracker@localhost:5432/postgres";
const redisUrl = process.env.TEST_REDIS_URL ?? "redis://localhost:6379/15";

async function admin(sql: string) {
  const db = await new DataSource({ type: "postgres", url: adminUrl }).initialize();
  await db.query(sql).finally(() => db.destroy());
}

export const job = (over: Partial<ProviderJob> = {}): ProviderJob => ({
  title: "Full Stack Developer",
  company: "Brightloop Labs",
  location: "Kolkata, West Bengal",
  workMode: "hybrid",
  description: "We need TypeScript, React and AWS. 2-4 years of experience.",
  postedAt: new Date(Date.now() - 3_600_000),
  sources: [{ platform: "Naukri", externalId: randomUUID(), url: "https://example.invalid/1" }],
  ...over,
});

export class FakeAi implements AiClient {
  calls: JsonRequest[] = [];
  embeds = 0;
  respond: (r: JsonRequest) => unknown = () => ({ score: 91, reason: "AI says it fits.", matchedSkills: ["React"], missingSkills: [] });
  async generateJson(r: JsonRequest) {
    this.calls.push(r);
    return this.respond(r);
  }
  async embed() {
    this.embeds += 1;
    return Array.from({ length: 768 }, () => 0.1);
  }
}

export class FakeProvider implements JobProvider {
  readonly name = "jsearch";
  configured = true;
  calls = 0;
  result: () => SearchPage = () => ({ jobs: [job()], cursor: null });
  async searchPage() {
    this.calls += 1;
    return this.result();
  }
}

/** A throwaway database and Redis namespace per test file. */
export async function createHarness(envOverrides: Record<string, string> = {}) {
  const name = `jt_test_${randomBytes(6).toString("hex")}`;
  await admin(`CREATE DATABASE ${name}`);
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    FRONTEND_ORIGIN: ORIGIN,
    DATABASE_URL: Object.assign(new URL(adminUrl), { pathname: `/${name}` }).toString(),
    REDIS_URL: redisUrl,
    OTP_HMAC_SECRET: "o".repeat(32),
    JWT_SECRET: "j".repeat(32),
    SMTP_HOST: "localhost",
    MAIL_FROM: "t@example.com",
    GEMINI_MODEL: "m",
    GEMINI_EMBEDDING_MODEL: "e",
    AI_REQUESTS_PER_MINUTE: "600000",
    AI_BUSY_WAIT_SECONDS: "0",
    AI_COOLDOWN_SECONDS: "0",
    ...envOverrides,
  });
  const db = await createDataSource(env.DATABASE_URL).initialize();
  await db.runMigrations();
  const redis = new Redis(redisUrl, { keyPrefix: `${name}:` });

  const codes = new Map<string, string>();
  const ai = new FakeAi();
  const provider = new FakeProvider();
  const queued: string[] = [];
  const infra: Infrastructure = {
    env,
    db,
    redis,
    logger: createLogger("silent"),
    mailer: { sendOtp: async (to, code) => void codes.set(to, code) },
    aiClient: ai,
    jobProviders: [provider],
    queue: { enqueue: async (id) => void queued.push(id) },
  };
  const services = createServices(infra);
  const app = createApp(infra, services);

  return {
    app, env, db, redis, services, codes, ai, provider, queued,
    async close() {
      const keys = await redis.keys(`${name}:*`);
      if (keys.length) await redis.del(...keys.map((k) => k.slice(name.length + 1)));
      await redis.quit();
      await db.destroy();
      await admin(`DROP DATABASE ${name} WITH (FORCE)`);
    },
  };
}

export type Harness = Awaited<ReturnType<typeof createHarness>>;

/** A tiny cookie jar. (supertest's agent won't send Secure cookies over plain http.) */
export class Client {
  cookies = new Map<string, string>();
  constructor(private readonly h: Harness) {}

  send(method: "get" | "post" | "put" | "delete", path: string) {
    const req = request(this.h.app)[method](`/api/v1${path}`).set("X-CSRF-Protection", "1").set("Origin", ORIGIN);
    if (this.cookies.size) req.set("Cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    req.on("response", (res) => {
      for (const line of [res.headers["set-cookie"] ?? []].flat()) {
        const [pair = ""] = line.split(";");
        const at = pair.indexOf("=");
        if (at < pair.length - 1) this.cookies.set(pair.slice(0, at), pair.slice(at + 1));
        else this.cookies.delete(pair.slice(0, at));
      }
    });
    return req;
  }
  get = (path: string) => this.send("get", path);
  post = (path: string, body?: object) => this.send("post", path).send(body);
  put = (path: string, body: object) => this.send("put", path).send(body);
  delete = (path: string) => this.send("delete", path);

  async signIn(email = `${randomUUID()}@example.com`) {
    await this.post("/auth/request-otp", { email }).expect(200);
    const res = await this.post("/auth/verify-otp", { email, code: this.h.codes.get(email) }).expect(200);
    return res.body.user as { id: string; email: string };
  }
}

export const profileBody = {
  skills: ["TypeScript", "React", "Node.js"],
  yearsExperience: 3,
  titles: ["Full Stack Developer"],
  workHistory: [],
  summary: null,
};

export const prefsBody = {
  titles: ["Full Stack Developer"],
  skills: ["TypeScript", "React", "Node.js"],
  minExperience: 1,
  maxExperience: 5,
  locations: ["Kolkata"],
  workModes: ["hybrid", "remote"],
  excludeWords: ["Intern"],
  noticePeriod: null,
};

/** Signed in, with a confirmed profile and preferences. */
export async function onboarded(h: Harness) {
  const client = new Client(h);
  const user = await client.signIn();
  await client.put("/profile", profileBody).expect(200);
  await client.post("/profile/confirm").expect(200);
  await client.put("/preferences", prefsBody).expect(200);
  return { client, user };
}
