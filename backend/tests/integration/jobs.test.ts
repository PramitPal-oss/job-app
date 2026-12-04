import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AiBusyError, AiLimitError } from "../../src/modules/ai/ai.errors";
import { createRefreshQueue, createRefreshWorker } from "../../src/modules/jobs/queue";
import { createLogger } from "../../src/common/logger/logger";
import { createHarness, job, onboarded, prefsBody, profileBody, type Harness } from "../helpers";

let h: Harness;
beforeAll(async () => (h = await createHarness({ JSEARCH_MONTHLY_LIMIT: "3", JSEARCH_MAX_QUERIES: "6", GEMINI_DAILY_LIMIT: "100", AI_SCORE_TOP_N: "2" })));
afterAll(async () => h?.close());
beforeEach(async () => {
  await h.db.query("TRUNCATE users, jobs CASCADE");
  // Each test signs in afresh; don't let that trip the real hourly sign-in limit.
  const prefix = h.redis.options.keyPrefix!;
  const limits = await h.redis.keys(`${prefix}rl:*`);
  if (limits.length) await h.redis.del(...limits.map((k) => k.slice(prefix.length)));
  await h.redis.del(`ai-limit:${new Date().toISOString().slice(0, 10)}`);
  h.ai.calls = [];
  h.ai.respond = () => ({ score: 91, reason: "AI says it fits.", matchedSkills: ["React"], missingSkills: [] });
  h.provider.calls = 0;
  h.provider.result = () => ({ jobs: [job()], cursor: null });
});

const source = (platform: string, externalId: string) => ({ platform, externalId, url: `https://example.invalid/${externalId}` });
const sample = () => [
  job({ sources: [source("Naukri", "a")] }),
  job({ company: "Kestrel Finserv", title: "Senior Full Stack Developer", location: "Bengaluru", workMode: "onsite", postedAt: new Date(Date.now() - 60_000), sources: [source("LinkedIn", "b")] }),
  job({ company: "Tidewater", title: "Full Stack Developer", location: "Kolkata", description: "TypeScript React Node.js", postedAt: new Date(Date.now() - 5 * 86_400_000), sources: [source("Indeed", "c")] }),
];

describe("dedupe", () => {
  it("merges by external id and by normalized key, and flags uncertain matches", async () => {
    const { client } = await onboarded(h);
    const ingest = async (jobs: ReturnType<typeof job>[]) => {
      h.provider.result = () => ({ jobs, cursor: null });
      await h.db.query("DELETE FROM api_usage");
      await h.services.refresh.run((await client.get("/me")).body.user.id);
    };
    await ingest([job({ sources: [source("Naukri", "1")] })]);
    await ingest([job({ title: "Changed title", sources: [source("Naukri", "1")] })]); // same listing
    await ingest([job({ company: "Brightloop Labs Pvt. Ltd.", location: "Kolkata", sources: [source("LinkedIn", "2")] })]); // same job
    await ingest([job({ title: "Senior Full Stack Developer", sources: [source("Indeed", "3")] })]); // similar
    await ingest([job({ location: "Pune", sources: [source("Indeed", "4")] })]); // other city

    const rows = await h.db.query("SELECT id, location, title, possible_duplicate_of AS dup FROM jobs ORDER BY created_at");
    expect(rows).toHaveLength(3);
    expect(rows[1].dup).toBe(rows[0].id);
    expect(rows[2].dup).toBeNull();
    const first = (await client.get(`/jobs/${rows[0].id}`).expect(200)).body.job;
    expect(first.sources.map((s: { platform: string }) => s.platform).sort()).toEqual(["LinkedIn", "Naukri"]);
    expect((await client.get(`/jobs/${rows[1].id}`)).body.job.possibleDuplicateOf).toBe(rows[0].id);
  });
});

describe("quota", () => {
  it("stops before the limit and keeps serving saved jobs", async () => {
    const { client, user } = await onboarded(h);
    await client.put("/preferences", { ...prefsBody, titles: ["Full Stack Developer", "Frontend"], locations: ["Kolkata", "Pune"] }).expect(200);
    const result = await h.services.refresh.run(user.id); // 4 queries, limit 3
    expect(result).toMatchObject({ requests: 3, limitReached: true });
    expect(h.provider.calls).toBe(3);
    expect((await h.services.refresh.run(user.id)).requests).toBe(0);
    expect(h.provider.calls).toBe(3);

    const list = await client.get("/jobs").expect(200);
    expect(list.body.items.length).toBeGreaterThan(0);
    expect(list.body.meta.usage).toEqual({ used: 3, limit: 3 });
    const refused = await client.post("/jobs/refresh").expect(429);
    expect(refused.body.error).toMatchObject({ code: "SEARCH_LIMIT_REACHED", retryAfter: expect.any(Number) });
  });

  it("counts usage across users, because the key is shared", async () => {
    const a = await onboarded(h);
    const b = await onboarded(h);
    for (const u of [a, b, a, b]) await h.services.refresh.run(u.user.id);
    expect(h.provider.calls).toBe(3);
  });

  it("says what the next refresh will cost", async () => {
    const { client } = await onboarded(h); // limit 3 a month
    const cost = async () => (await client.get("/jobs")).body.meta.refreshCost;
    expect(await cost()).toBe(1);
    await client.put("/preferences", { ...prefsBody, titles: ["A", "B"], locations: ["Kolkata", "Pune"] }).expect(200);
    expect(await cost()).toBe(3); // capped by what is left of the limit
  });

  it("moves on to the remaining combinations at the next refresh", async () => {
    const { client, user } = await onboarded(h);
    await client.put("/preferences", { ...prefsBody, titles: ["A", "B"], locations: ["Kolkata", "Pune"] }).expect(200);
    const seen: string[] = [];
    h.provider.searchPage = async (q?: { title: string; location: string | null }) => {
      seen.push(`${q!.title}@${q!.location}`);
      return { jobs: [], cursor: null };
    };
    try {
      await h.services.refresh.run(user.id); // limit 3 of 4
      await h.db.query("DELETE FROM api_usage");
      await h.services.refresh.run(user.id);
      expect(seen.slice(0, 4).sort()).toEqual(["A@Kolkata", "A@Pune", "B@Kolkata", "B@Pune"]);
    } finally {
      delete (h.provider as { searchPage?: unknown }).searchPage;
    }
  });

  it("suggests titles from your own jobs only", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: [job(), job({ company: "Other", title: "Senior Full Stack Developer" })], cursor: null });
    await h.services.refresh.run(user.id);
    expect((await client.get("/suggestions/titles?q=full").expect(200)).body.titles[0]).toEqual({ title: "Full Stack Developer", count: 2 });
    const stranger = await onboarded(h);
    await h.db.query("DELETE FROM job_scores WHERE user_id = $1", [stranger.user.id]);
    expect((await stranger.client.get("/suggestions/titles?q=full stack developer")).body.titles[0].count).toBe(0);
    await client.put("/preferences", { ...prefsBody, titles: ["a", "b", "c", "d"] }).expect(400);
  });

  it("asks AI for titles once per profile change, and counts skills for free", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: sample(), cursor: null });
    h.ai.respond = () => ({ score: 80, reason: "ok", matchedSkills: [], missingSkills: ["AWS"] });
    await h.services.refresh.run(user.id);

    h.ai.calls = [];
    const skills = (await client.get("/suggestions/skills").expect(200)).body;
    expect(skills).toEqual({ basedOn: 2, skills: [{ skill: "AWS", count: 2 }] });
    expect(h.ai.calls).toHaveLength(0);

    h.ai.respond = () => ({ titles: ["Backend Developer", "backend developer", "AI Engineer"] });
    const first = (await client.post("/suggestions/titles/ai").expect(200)).body;
    expect(first).toEqual({ titles: ["Backend Developer", "AI Engineer"], cached: false });
    expect((await client.post("/suggestions/titles/ai").expect(200)).body.cached).toBe(true);
    expect(h.ai.calls).toHaveLength(1);

    await client.put("/profile", { ...profileBody, yearsExperience: 6 }).expect(200);
    expect((await client.post("/suggestions/titles/ai").expect(200)).body.cached).toBe(false);
    await client.delete("/profile").expect(204);
    await client.post("/suggestions/titles/ai").expect(404);
  });

  it("flags a failed fetch and stops spending quota", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => {
      throw new Error("down");
    };
    expect(await h.services.refresh.run(user.id)).toMatchObject({ failed: true, requests: 1 });
    expect((await client.get("/jobs")).body.meta).toMatchObject({ lastFetchFailed: true, lastUpdatedAt: null });
  });
});

describe("list, filters and tracking", () => {
  it("sorts, filters, paginates and hides applied or dismissed jobs", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: sample(), cursor: null });
    h.ai.respond = () => {
      throw new AiLimitError();
    };
    await h.services.refresh.run(user.id);
    const items = async (qs = "") => (await client.get(`/jobs${qs}`).expect(200)).body.items as { id: string; company: string; score: { value: number } }[];

    const best = await items();
    expect(best).toHaveLength(3);
    expect(best.map((j) => j.score.value)).toEqual(best.map((j) => j.score.value).sort((x, y) => y - x));
    expect((await items("?sort=newest")).map((j) => j.company)).toEqual(["Kestrel Finserv", "Brightloop Labs", "Tidewater"]);

    for (const sort of ["best", "newest"]) {
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const page: { body: { items: { id: string }[]; nextCursor: string | null } } = await client.get(`/jobs?sort=${sort}&limit=1${cursor ? `&cursor=${cursor}` : ""}`).expect(200);
        seen.push(...page.body.items.map((j) => j.id));
        cursor = page.body.nextCursor;
      } while (cursor);
      expect(new Set(seen).size).toBe(3);
      expect(seen).toHaveLength(3);
    }

    expect(await items("?search=kestrel")).toHaveLength(1);
    expect(await items("?search=%25")).toHaveLength(0);
    expect(await items("?location=Kolkata")).toHaveLength(2);
    expect(await items("?workMode=onsite")).toHaveLength(1);
    expect(await items("?source=linkedin,indeed")).toHaveLength(2);
    expect(await items("?source=linkedin&source=naukri")).toHaveLength(2);
    expect(await items("?postedWithin=24h")).toHaveLength(2);
    await client.get("/jobs?cursor=garbage").expect(400);
    await client.get("/jobs?limit=500").expect(400);

    // Search reaches the description, where skills are named.
    expect(await items("?search=aws")).toHaveLength(2);
    expect((await client.get("/jobs?limit=1")).body.meta.total).toBe(3);

    const facets = (await client.get("/jobs/facets?location=kolkata").expect(200)).body;
    expect(facets.total).toBe(2);
    // The location group ignores its own selection; the others respect it.
    expect(facets.locations).toEqual([{ value: "Kolkata", count: 2 }, { value: "Bengaluru", count: 1 }]);
    expect(facets.workModes).toEqual([{ value: "hybrid", count: 2 }]);
    expect(facets.sources).toEqual([{ value: "Indeed", count: 1 }, { value: "Naukri", count: 1 }]);
    expect((await client.get("/jobs/counts").expect(200)).body).toEqual({ jobs: 3, applied: 0, dismissed: 0 });
    for (const listed of (await client.get("/jobs")).body.items) {
      expect(listed.scoreFactors.reduce((sum: number, f: { points: number }) => sum + f.points, 0)).toBe(listed.score.value);
    }

    await client.put("/preferences", { ...prefsBody, excludeWords: ["Senior"] }).expect(200);
    expect(await items()).toHaveLength(2);

    const [one, two] = await items();
    await client.post(`/jobs/${one!.id}/applied`).expect(204);
    await client.post(`/jobs/${two!.id}/dismissed`).expect(204);
    expect(await items()).toHaveLength(0);
    expect((await client.get("/jobs/applied").expect(200)).body.items).toMatchObject([{ id: one!.id, markedAt: expect.any(String) }]);
    expect((await client.get("/jobs/dismissed")).body.items).toHaveLength(1);
    await client.delete(`/jobs/${one!.id}/status`).expect(204);
    await client.delete(`/jobs/${one!.id}/status`).expect(204);
    expect(await items()).toHaveLength(1);
    expect((await client.get("/jobs/counts")).body).toEqual({ jobs: 1, applied: 0, dismissed: 1 });
    await client.get("/jobs/not-a-uuid").expect(400);
  });

  it("lists the same link once, even under two source names", async () => {
    const { client, user } = await onboarded(h);
    const url = "https://example.invalid/same";
    h.provider.result = () => ({ jobs: [job({ sources: [{ platform: "LinkedIn", externalId: "s1", url }, { platform: "LinkedIn India", externalId: "s1", url }] })], cursor: null });
    await h.services.refresh.run(user.id);
    expect((await client.get("/jobs")).body.items[0].sources).toHaveLength(1);
  });

  it("falls back to the first-seen date when a listing has no posting date", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: [job({ postedAt: null })], cursor: null });
    await h.services.refresh.run(user.id);

    const [found] = (await client.get("/jobs?postedWithin=24h").expect(200)).body.items;
    expect(found).toMatchObject({ postedAt: null, firstSeenAt: expect.any(String) });

    await h.db.query("UPDATE jobs SET created_at = now() - interval '5 days'");
    expect((await client.get("/jobs?postedWithin=3d")).body.items).toHaveLength(0);
    expect((await client.get("/jobs?postedWithin=7d")).body.items).toHaveLength(1);
  });

  it("does not let a user reach jobs that were never matched to them", async () => {
    const a = await onboarded(h);
    await h.services.refresh.run(a.user.id);
    const [{ id }] = await h.db.query("SELECT id FROM jobs");
    const b = await onboarded(h);
    await h.db.query("DELETE FROM job_scores WHERE user_id = $1", [b.user.id]);
    await b.client.get(`/jobs/${id}`).expect(404);
    await b.client.post(`/jobs/${id}/applied`).expect(404);
  });
});

describe("AI scoring", () => {
  it("scores only the top N per day, once per profile version", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: sample(), cursor: null });
    expect((await h.services.refresh.run(user.id)).aiScored).toBe(2);
    expect((await h.services.refresh.run(user.id)).aiScored).toBe(0);
    expect(h.ai.calls).toHaveLength(2);
    const kinds = (await client.get("/jobs")).body.items.map((j: { score: { kind: string } }) => j.score.kind).sort();
    expect(kinds).toEqual(["ai", "ai", "basic"]);
    for (const listed of (await client.get("/jobs")).body.items) {
      expect(listed.scoreFactors.length).toBe(listed.score.kind === "ai" ? 0 : 5);
    }

    // Rules are re-applied, but the paid-for AI score survives.
    await client.put("/preferences", prefsBody).expect(200);
    expect((await h.db.query("SELECT 1 FROM job_scores WHERE kind = 'ai'")).length).toBe(2);

    // The job text is fenced off and declared untrusted.
    expect(h.ai.calls[0]!.system).toMatch(/UNTRUSTED/);

    await client.put("/profile", { ...profileBody, yearsExperience: 5 }).expect(200);
    const after = (await client.get("/jobs")).body.items;
    expect(after.every((j: { score: { kind: string } }) => j.score.kind === "basic")).toBe(true);
  });

  it("waits and retries on a per-minute limit, without switching AI off", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: sample(), cursor: null });
    let calls = 0;
    h.ai.respond = () => {
      if (++calls === 1) throw new AiBusyError();
      return { score: 70, reason: "ok", matchedSkills: [], missingSkills: [] };
    };
    expect((await h.services.refresh.run(user.id)).aiScored).toBe(2);
    expect(calls).toBe(3); // rejected once, then both jobs
    expect((await client.get("/jobs")).body.meta.aiLimitReached).toBe(false);
  });

  it("gives up for now, not for the day, if the service stays busy", async () => {
    const { client, user } = await onboarded(h);
    h.ai.respond = () => {
      throw new AiBusyError();
    };
    expect((await h.services.refresh.run(user.id)).aiScored).toBe(0);
    expect(h.ai.calls).toHaveLength(4); // one try and three retries
    expect((await client.get("/jobs")).body.meta.aiLimitReached).toBe(false);
  });

  it("falls back to basic scores when the AI limit is reached or output is invalid", async () => {
    const { client, user } = await onboarded(h);
    h.provider.result = () => ({ jobs: sample(), cursor: null });
    h.ai.respond = () => ({ score: 5000 });
    expect((await h.services.refresh.run(user.id)).aiScored).toBe(0);

    h.ai.calls = [];
    h.ai.respond = () => {
      throw new AiLimitError();
    };
    await h.db.query("DELETE FROM api_usage");
    expect((await h.services.refresh.run(user.id)).aiScored).toBe(0);
    expect(h.ai.calls).toHaveLength(1); // stops at the first limit error
    const list = await client.get("/jobs");
    expect(list.body.meta.aiLimitReached).toBe(true);
    expect(list.body.items).toHaveLength(3);
    expect(list.body.items[0].score.kind).toBe("basic");
  });
});

describe("refresh", () => {
  it("queues once, then enforces the cooldown", async () => {
    const { client, user } = await onboarded(h);
    h.queued.length = 0;
    expect((await client.post("/jobs/refresh").expect(202)).body.retryAfter).toBe(900);
    expect((await client.get("/jobs")).body.meta.refreshing).toBe(true);
    const again = await client.post("/jobs/refresh").expect(429);
    expect(again.body.error.code).toBe("REFRESH_COOLDOWN");
    expect(again.body.error.retryAfter).toBeGreaterThan(800);
    expect(h.queued).toEqual([user.id]);
    await h.services.refresh.run(user.id);
    expect((await client.get("/jobs")).body.meta.refreshing).toBe(false);
  });

  it("runs through a real BullMQ queue and worker", async () => {
    const prefix = h.redis.options.keyPrefix!.replace(":", "");
    const queue = createRefreshQueue(h.env.REDIS_URL, prefix);
    let done: (id: string) => void;
    const processed = new Promise<string>((resolve) => (done = resolve));
    const worker = createRefreshWorker(h.env.REDIS_URL, { refresh: async (id) => done(id), daily: async () => {} }, createLogger("silent"), prefix);
    try {
      await queue.scheduleDaily("30 1 * * *");
      await queue.enqueue("user-1");
      expect(await processed).toBe("user-1");
    } finally {
      await worker.close();
      await queue.queue.obliterate({ force: true });
      await queue.close();
    }
  });
});

describe("embeddings flag", () => {
  it("is off by default, and reorders the shortlist when on", async () => {
    const off = await onboarded(h);
    await h.services.refresh.run(off.user.id);
    expect(h.ai.embeds).toBe(0);

    const on = await createHarness({ EMBEDDINGS_ENABLED: "true" });
    try {
      const { user } = await onboarded(on);
      expect((await on.services.refresh.run(user.id)).aiScored).toBe(1);
      expect(on.ai.embeds).toBe(2); // profile + one job
      expect((await on.db.query("SELECT 1 FROM jobs WHERE embedding IS NOT NULL")).length).toBe(1);
    } finally {
      await on.close();
    }
  });
});
