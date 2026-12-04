import { describe, expect, it } from "vitest";
import { parseEnv } from "../../src/common/config/env";

const valid = {
  NODE_ENV: "test",
  FRONTEND_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  REDIS_URL: "redis://localhost:6379",
  OTP_HMAC_SECRET: "a".repeat(32),
  JWT_SECRET: "b".repeat(32),
  SMTP_HOST: "localhost",
  MAIL_FROM: "a@example.com",
  GEMINI_MODEL: "model",
  GEMINI_EMBEDDING_MODEL: "embed",
};

describe("parseEnv", () => {
  it("accepts a valid environment and applies defaults", () => {
    expect(parseEnv(valid)).toMatchObject({ PORT: 4000, LOG_LEVEL: "info" });
  });

  it("names every missing variable", () => {
    expect(() => parseEnv({})).toThrow(/NODE_ENV[\s\S]*FRONTEND_ORIGIN[\s\S]*DATABASE_URL[\s\S]*REDIS_URL/);
  });

  it("requires API keys in production only", () => {
    expect(() => parseEnv({ ...valid, NODE_ENV: "production" })).toThrow(/GEMINI_API_KEY[\s\S]*JSEARCH_API_KEY/);
    expect(() => parseEnv(valid)).not.toThrow();
  });

  it("rejects short secrets without printing them", () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: "tooshortvalue" })).toThrow(/JWT_SECRET/);
    expect(() => parseEnv({ ...valid, JWT_SECRET: "tooshortvalue" })).not.toThrow(/tooshortvalue/);
  });

  it("rejects an origin with a path or trailing slash", () => {
    expect(() => parseEnv({ ...valid, FRONTEND_ORIGIN: "http://localhost:3000/" })).toThrow(/FRONTEND_ORIGIN/);
  });
});
