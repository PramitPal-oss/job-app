import { createHash } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Client, createHarness, ORIGIN, type Harness } from "../helpers";

let h: Harness;
beforeAll(async () => (h = await createHarness()));
afterAll(async () => h?.close());
beforeEach(async () => {
  // Every test starts with fresh rate limits.
  const prefix = h.redis.options.keyPrefix!;
  const keys = await h.redis.keys(`${prefix}*`);
  if (keys.length) await h.redis.del(...keys.map((k) => k.slice(prefix.length)));
});

const email = "person@example.com";
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const otpKey = (address: string) => `otp:${sha(address)}`;
const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

async function requestCode(client: Client, address = email) {
  await client.post("/auth/request-otp", { email: address }).expect(200);
  return h.codes.get(address)!;
}

describe("OTP", () => {
  it("signs in, creates the user once and sets protected cookies", async () => {
    const client = new Client(h);
    const code = await requestCode(client, "new@example.com");
    expect(code).toMatch(/^\d{6}$/);
    const res = await client.post("/auth/verify-otp", { email: "NEW@example.com ", code }).expect(200);
    expect(res.body.user).toMatchObject({ email: "new@example.com", profileConfirmed: false });
    const cookies = [res.headers["set-cookie"]].flat() as string[];
    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    expect(cookies.find((c) => c.startsWith("jt_refresh"))).toContain("Path=/api/v1/auth");
    await client.get("/me").expect(200);
  });

  it("answers the same for known and unknown emails", async () => {
    await new Client(h).signIn("known@example.com");
    await h.redis.del(`otp-cooldown:${sha("known@example.com")}`);
    const a = await new Client(h).post("/auth/request-otp", { email: "known@example.com" });
    const b = await new Client(h).post("/auth/request-otp", { email: "unknown@example.com" });
    expect([a.status, a.body]).toEqual([b.status, b.body]);
    expect(await h.db.query("SELECT 1 FROM users WHERE email = 'unknown@example.com'")).toEqual([]);
  });

  it("stores only an HMAC, with a 5 minute TTL", async () => {
    const code = await requestCode(new Client(h));
    const stored = await h.redis.hgetall(otpKey(email));
    expect(stored.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(code);
    expect(stored.hash).not.toBe(sha(code));
    const ttl = await h.redis.ttl(otpKey(email));
    expect(ttl).toBeGreaterThan(290);
    expect(ttl).toBeLessThanOrEqual(300);
  });

  it("rejects an expired code", async () => {
    const client = new Client(h);
    const code = await requestCode(client);
    await h.redis.pexpire(otpKey(email), 1);
    await new Promise((r) => setTimeout(r, 20));
    const res = await client.post("/auth/verify-otp", { email, code }).expect(400);
    expect(res.body.error.code).toBe("OTP_EXPIRED");
  });

  it("allows a code only once, even in parallel", async () => {
    const client = new Client(h);
    const code = await requestCode(client);
    const results = await Promise.all([1, 2, 3].map(() => new Client(h).post("/auth/verify-otp", { email, code })));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    await client.post("/auth/verify-otp", { email, code }).expect(400);
  });

  it("locks after 5 wrong attempts", async () => {
    const client = new Client(h);
    const code = await requestCode(client);
    for (let i = 0; i < 4; i++) {
      const res = await client.post("/auth/verify-otp", { email, code: wrong(code) }).expect(400);
      expect(res.body.error.code).toBe("OTP_INVALID");
    }
    const fifth = await client.post("/auth/verify-otp", { email, code: wrong(code) }).expect(429);
    expect(fifth.body.error.code).toBe("TOO_MANY_ATTEMPTS");
    await client.post("/auth/verify-otp", { email, code }).expect(429);
  });

  it("makes you wait 60s to resend", async () => {
    const client = new Client(h);
    await requestCode(client);
    const res = await client.post("/auth/request-otp", { email }).expect(429);
    expect(res.body.error.code).toBe("RESEND_TOO_SOON");
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(50);
  });

  it("limits sends per email per hour", async () => {
    const client = new Client(h);
    for (let i = 0; i < 5; i++) {
      await requestCode(client);
      await h.redis.del(`otp-cooldown:${sha(email)}`);
    }
    const res = await client.post("/auth/request-otp", { email }).expect(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });

  it("limits sends per IP per hour", async () => {
    const client = new Client(h);
    for (let i = 0; i < 20; i++) await requestCode(client, `ip${i}@example.com`);
    const res = await client.post("/auth/request-otp", { email: "ip21@example.com" }).expect(429);
    expect(res.body.error.retryAfter).toBeGreaterThan(0);
  });
});

describe("sessions", () => {
  it("rotates the refresh token and revokes the family on reuse", async () => {
    const client = new Client(h);
    await client.signIn("rotate@example.com");
    const first = client.cookies.get("jt_refresh")!;
    await client.post("/auth/refresh").expect(204);
    const second = client.cookies.get("jt_refresh")!;
    expect(second).not.toBe(first);

    const thief = new Client(h);
    thief.cookies.set("jt_refresh", first);
    await thief.post("/auth/refresh").expect(401);

    // The legitimate, newer token is now dead too.
    await client.post("/auth/refresh").expect(401);
    expect(client.cookies.has("jt_refresh")).toBe(false);
    const [{ live }] = await h.db.query("SELECT count(*)::int AS live FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = 'rotate@example.com' AND revoked_at IS NULL");
    expect(live).toBe(0);
  });

  it("stores refresh tokens hashed", async () => {
    const client = new Client(h);
    await client.signIn("hashed@example.com");
    const token = client.cookies.get("jt_refresh")!;
    const rows = await h.db.query("SELECT refresh_token_hash AS hash FROM sessions");
    expect(rows.map((r: { hash: string }) => r.hash)).toContain(sha(token));
    expect(JSON.stringify(rows)).not.toContain(token);
  });

  it("rejects expired refresh tokens and forged access tokens", async () => {
    const client = new Client(h);
    await client.signIn("expired@example.com");
    await h.db.query("UPDATE sessions SET expires_at = now() - interval '1 second'");
    await client.post("/auth/refresh").expect(401);
    const forged = new Client(h);
    const none = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    forged.cookies.set("jt_access", `${none({ alg: "none" })}.${none({ sub: "x" })}.`);
    await forged.get("/me").expect(401);
  });

  it("logout revokes the session", async () => {
    const client = new Client(h);
    await client.signIn("logout@example.com");
    const token = client.cookies.get("jt_refresh")!;
    await client.post("/auth/logout").expect(204);
    expect(client.cookies.size).toBe(0);
    client.cookies.set("jt_refresh", token);
    await client.post("/auth/refresh").expect(401);
  });
});

describe("request protection", () => {
  const post = () => request(h.app).post("/api/v1/auth/logout");

  it("requires the CSRF header and an allowed origin", async () => {
    expect((await post()).body.error.code).toBe("CSRF_REJECTED");
    await post().set("X-CSRF-Protection", "1").set("Origin", "https://evil.example").expect(403);
    await post().set("X-CSRF-Protection", "1").set("Origin", ORIGIN).expect(204);
  });

  it("allows only the frontend origin in CORS and sets Helmet headers", async () => {
    const good = await request(h.app).get("/api/v1/health").set("Origin", ORIGIN);
    const bad = await request(h.app).get("/api/v1/health").set("Origin", "https://evil.example");
    expect(good.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
    expect(good.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("uses the error shape for bad input", async () => {
    const client = new Client(h);
    expect((await client.post("/auth/request-otp", { email: "nope" }).expect(400)).body.error.code).toBe("VALIDATION_ERROR");
    expect((await client.send("post", "/auth/request-otp").set("Content-Type", "application/json").send("{")).body.error.code).toBe("INVALID_JSON");
    expect((await client.get("/missing").expect(404)).body.error.code).toBe("NOT_FOUND");
    await client.get("/me").expect(401);
  });
});
