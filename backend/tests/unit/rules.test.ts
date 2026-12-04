import { describe, expect, it, vi } from "vitest";
import { compareKeys, normalizedKey } from "../../src/modules/jobs/dedupe";
import { buildQueries } from "../../src/modules/jobs/fetch.service";
import { createJSearchProvider, mapJSearchJob } from "../../src/modules/jobs/providers/jsearch.provider";
import { basicScore, mentions, requiredExperience, type Candidate } from "../../src/modules/jobs/scoring";
import { assertSafeZip, scrubIdentifiers } from "../../src/modules/profile/cv.parser";

const candidate: Candidate = {
  skills: ["TypeScript", "React"],
  titles: ["Full Stack Developer"],
  years: 3,
  minExperience: null,
  maxExperience: null,
  locations: ["Kolkata"],
  workModes: ["hybrid"],
  excludeWords: ["Intern"],
};
const posting = { title: "Full Stack Developer", description: "TypeScript, React. 2-4 years.", location: "Kolkata", workMode: "hybrid" };

describe("dedupe keys", () => {
  const key = normalizedKey("Acme Pvt Ltd", "Sr. Developer", "Kolkata, WB");

  it("normalizes company, title and city", () => {
    expect(key).toBe("acme|senior developer|kolkata");
    expect(normalizedKey("X", "C++ Developer", null)).not.toBe(normalizedKey("X", "C# Developer", null));
  });

  it("is certain only about complete identical keys", () => {
    expect(compareKeys(key, key)).toBe("same");
    expect(compareKeys("acme|developer|", "acme|developer|")).toBe("possible");
    expect(compareKeys(key, "acme|senior developer|pune")).toBe("different");
    expect(compareKeys(key, "other|senior developer|kolkata")).toBe("different");
  });
});

describe("basic score", () => {
  it("gives a perfect fit 100", () => {
    expect(basicScore(candidate, posting)).toMatchObject({ score: 100, hidden: false, matchedSkills: ["TypeScript", "React"], missingSkills: [] });
  });

  it("lowers the score for missing skills, experience, location and work mode", () => {
    const worse = basicScore(candidate, { title: "Full Stack Developer", description: "TypeScript, AWS, Kafka. 8+ years of experience.", location: "Pune", workMode: "onsite" });
    expect(worse.score).toBeLessThan(55);
    expect([...worse.missingSkills].sort()).toEqual(["AWS", "Kafka"]);
    expect(worse.reason).toMatch(/Asks for 8\+ years/);
    expect(worse.factors.reduce((sum, f) => sum + f.points, 0)).toBe(worse.score);
    expect(worse.factors).toContainEqual({ label: "Location is outside your preferences", points: 0, max: 10 });
  });

  it("hides excluded words and unrelated jobs", () => {
    expect(basicScore(candidate, { ...posting, title: "Full Stack Intern" })).toMatchObject({ score: 0, hidden: true });
    expect(basicScore(candidate, { ...posting, title: "Chef", description: "Cooking" }).hidden).toBe(true);
    expect(basicScore(candidate, { ...posting, description: "internal tools in React" }).hidden).toBe(false);
  });

  it("matches whole terms only", () => {
    expect(mentions("JavaScript", "Java")).toBe(false);
    expect(mentions("C++ and .NET.", "C")).toBe(false);
    expect(mentions("C++ and .NET.", ".NET")).toBe(true);
    expect(requiredExperience("3 to 5 yrs")).toEqual({ min: 3, max: 5 });
    expect(requiredExperience("founded 10 years ago")).toBeNull();
  });
});

describe("JSearch", () => {
  const raw = {
    job_id: "1",
    job_title: "Dev",
    employer_name: "Acme",
    job_publisher: "LinkedIn",
    job_apply_link: "https://example.invalid/a",
    apply_options: [{ publisher: "Evil", apply_link: "javascript:alert(1)" }],
    job_city: "Kolkata",
    job_is_remote: true,
  };

  it("maps to the internal format and drops unsafe links", () => {
    expect(mapJSearchJob(raw)).toMatchObject({ location: "Kolkata", workMode: "remote", sources: [{ platform: "LinkedIn", externalId: "1" }] });
    expect(mapJSearchJob(raw)!.sources).toHaveLength(1);
    expect(mapJSearchJob({ job_title: "x" })).toBeNull();
  });

  it("calls search-v2 with the key in a header", async () => {
    const fetchFn = vi.fn(async (_url: URL, _init: RequestInit) => new Response(JSON.stringify({ data: { jobs: [raw], cursor: "next" } })));
    const provider = createJSearchProvider({ JSEARCH_API_KEY: "k", JSEARCH_BASE_URL: "https://api.example.invalid/jsearch", JSEARCH_COUNTRY: "in" } as never, fetchFn as never);
    const page = await provider.searchPage({ title: "Dev", location: "Remote India" }, null);
    expect(page).toMatchObject({ cursor: "next", jobs: [{ company: "Acme" }] });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url.pathname).toBe("/jsearch/search-v2");
    expect(url.searchParams.get("work_from_home")).toBe("true");
    expect(url.toString()).not.toContain("api_key");
    expect(init.headers).toEqual({ "x-api-key": "k" });
  });

  it("caps titles x locations", () => {
    expect(buildQueries(["a", "b"], ["x", "y"], 3)).toHaveLength(3);
    expect(buildQueries(["a"], [], 6)).toEqual([{ title: "a", location: null }]);
  });
});

describe("CV safety", () => {
  it("rejects a zip that declares a huge unpacked size", () => {
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt32LE(0xfffffff0, 24);
    expect(() => assertSafeZip(entry)).toThrow(/couldn't read/);
  });

  it("scrubs emails, links and phone numbers but keeps year ranges", () => {
    const out = scrubIdentifiers("a.b@x.co https://x.co/me +91 98765-43210 worked 2019 - 2023");
    expect(out).toBe("[email] [link] [phone] worked 2019 - 2023");
  });
});
