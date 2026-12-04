import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dashboardSchema } from "../../src/modules/dashboard/dashboard.schema";
import { createHarness, job, onboarded, Client, type Harness } from "../helpers";

let h: Harness;
beforeAll(async () => (h = await createHarness({ AI_SCORE_TOP_N: "3" })));
afterAll(async () => h?.close());

const listing = (n: number, title: string, location: string, platform: string) =>
  job({ company: `Company ${n}`, title, location, sources: [{ platform, externalId: `d${n}`, url: `https://example.invalid/d${n}` }] });

describe("dashboard", () => {
  it("needs a confirmed profile", async () => {
    const client = new Client(h);
    await client.signIn();
    await client.get("/dashboard").expect(409);
    await new Client(h).get("/dashboard").expect(401);
  });

  it("counts only this user's saved jobs, without spending searches or AI", async () => {
    const { client, user } = await onboarded(h);
    h.ai.respond = () => ({ score: 90, reason: "Fits.", matchedSkills: ["React"], missingSkills: ["Kubernetes", "React"] });
    h.provider.result = () => ({
      jobs: [listing(1, "Full Stack Developer", "Kolkata", "Naukri"), listing(2, "Full Stack Developer", "Kolkata, West Bengal", "Naukri"), listing(3, "Full Stack Developer", "Pune", "LinkedIn")],
      cursor: null,
    });
    await h.services.refresh.run(user.id);
    // One job belongs to an earlier week.
    await h.db.query("UPDATE jobs SET created_at = now() - interval '14 days' WHERE company = 'Company 3'");

    const calls = { search: h.provider.calls, ai: h.ai.calls.length };
    const first = dashboardSchema.parse((await client.get("/dashboard").expect(200)).body);
    expect({ search: h.provider.calls, ai: h.ai.calls.length }).toEqual(calls);

    expect(first.weeks).toHaveLength(8);
    expect(first.weeks.map((w) => w.found).slice(-3)).toEqual([1, 0, 2]);
    expect(first).toMatchObject({ totalJobs: 3, aiScored: 3, average: 90, averagePreviously: 90, firstWeek: false, appliedTotal: 0 });
    expect(first.spread).toEqual({ below50: 0, from50: 0, from75: 3 });
    expect(first.strong.count).toBe(3);
    // Skills already in the profile are left out.
    expect(first.missingSkills).toEqual([{ label: "Kubernetes", count: 3 }]);
    expect(first.cities).toEqual([{ label: "Kolkata", count: 2 }, { label: "Pune", count: 1 }]);
    expect(first.sources).toEqual([{ label: "Naukri", count: 2 }, { label: "LinkedIn", count: 1 }]);

    await client.post(`/jobs/${first.strong.top[0]!.id}/applied`).expect(204);
    await client.post(`/jobs/${first.strong.top[1]!.id}/dismissed`).expect(204);
    const next = dashboardSchema.parse((await client.get("/dashboard")).body);
    expect(next.strong.count).toBe(1);
    expect(next.appliedTotal).toBe(1);
    expect(next.weeks.at(-1)!.applied).toBe(1);
    expect(next.totalJobs).toBe(3);

    // Another person scores the same shared jobs, but never sees this user's actions.
    const other = await onboarded(h);
    const theirs = dashboardSchema.parse((await other.client.get("/dashboard")).body);
    expect(theirs.appliedTotal).toBe(0);
    expect(theirs.weeks.every((w) => w.applied === 0)).toBe(true);
    expect(theirs.strong.count).toBe(3);
  });
});
