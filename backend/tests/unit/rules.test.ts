import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { searchCities } from "../../src/modules/locations/locations.service";
import { baseTitle, suggestTitles } from "../../src/modules/suggestions/titles";
import { fromTooManyRequests } from "../../src/modules/ai/ai.errors";
import { marketSkills } from "../../src/modules/suggestions/market-skills";
import { shapeOnly } from "../../src/modules/ai/ai.service";
import { aiProfileSchema } from "../../src/modules/profile/profile.schema";
import { compareKeys, normalizedKey } from "../../src/modules/jobs/dedupe";
import { buildQueries, takeFrom } from "../../src/modules/jobs/fetch.service";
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

  it("treats different spellings of a skill as the same", () => {
    const own = { ...candidate, skills: ["React.js", "Express.js", "HTML5", "NodeJS"] };
    const result = basicScore(own, { ...posting, description: "React, Express, HTML and Node.js" });
    expect(result.matchedSkills).toEqual(["React.js", "Express.js", "HTML5", "NodeJS"]);
    expect(result.missingSkills).toEqual([]);
    expect(mentions("We use ReactJS", "React")).toBe(true);
  });

  it("counts a starred skill double", () => {
    const job = { ...posting, description: "React and AWS" };
    const plain = basicScore(candidate, job).score;
    expect(basicScore({ ...candidate, topSkills: ["react.js"] }, job).score).toBeGreaterThan(plain);
  });

  it("treats old and new city names as one place", () => {
    const result = basicScore({ ...candidate, locations: ["Bengaluru"] }, { ...posting, location: "Bangalore, Karnataka" });
    expect(result.factors).toContainEqual({ label: "Location is in your preferences", points: 10, max: 10 });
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

  it("rotates through every title and city, covering all titles first", () => {
    const all = buildQueries(["a", "b", "c"], ["w", "x", "y", "z"]);
    expect(all).toHaveLength(12);
    const first = takeFrom(all, 0, 6);
    expect(new Set(first.map((q) => q.title)).size).toBe(3);
    const second = takeFrom(all, 6, 6);
    expect(new Set([...first, ...second].map((q) => `${q.title}|${q.location}`)).size).toBe(12);
    expect(takeFrom(all, 10, 4)).toEqual([all[10], all[11], all[0], all[1]]);
    expect(takeFrom(buildQueries(["a"], []), 5, 6)).toEqual([{ title: "a", location: null }]);
  });
});

describe("market skills", () => {
  it("counts once per job, merges spellings and skips what you have", () => {
    const jobs = [["AWS", "aws", "React", "4+ years of backend experience"], ["AWS", "Kafka", "Postgres"], ["Kafka"], ["Rust"]];
    expect(marketSkills(jobs, ["React.js", "PostgreSQL"])).toEqual([{ skill: "AWS", count: 2 }, { skill: "Kafka", count: 2 }]);
  });
});

describe("Gemini 429s", () => {
  it("only treats a per-day quota as the daily limit", () => {
    expect(fromTooManyRequests('{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}').code).toBe("AI_LIMIT_REACHED");
    expect(fromTooManyRequests('{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}').code).toBe("AI_BUSY");
    expect(fromTooManyRequests("Resource has been exhausted").code).toBe("AI_BUSY");
  });
});

describe("AI schema", () => {
  it("sends Gemini the shape without the limits", () => {
    const sent = JSON.stringify(shapeOnly(z.toJSONSchema(aiProfileSchema, { io: "input" })));
    expect(sent).not.toMatch(/maxItems|maxLength|minimum|maximum|\$schema/);
    expect(sent).toContain("bullets");
  });
});

describe("city search", () => {
  it("lists big cities first and finds old names", () => {
    expect(searchCities("").slice(0, 3).map((c) => c.name)).toContain("Mumbai");
    expect(searchCities("kolk")[0]).toEqual({ name: "Kolkata", state: "West Bengal" });
    expect(searchCities("Bangal")[0]!.name).toBe("Bengaluru");
    expect(searchCities("gurgaon")[0]!.name).toBe("Gurugram");
    expect(searchCities("zzzzz")).toEqual([]);
    expect(searchCities("a")).toHaveLength(20);
  });
});

describe("title suggestions", () => {
  it("strips levels and extra text from listing titles", () => {
    expect(baseTitle("Sr. Full-Stack Developer II (Remote) - Payments")).toBe("Full Stack Developer");
    expect(baseTitle("SDE2 Backend Engineer | Fintech")).toBe("Backend Engineer");
    expect(baseTitle(".NET Developer")).toBe(".NET Developer");
  });

  it("ranks titles seen in your jobs and ignores one-off noise", () => {
    const jobs = ["Senior React Developer", "React Developer", "Growth Wizard", "Prompt Engineer", "Prompt Engineer II"];
    expect(suggestTitles("react", jobs)[0]).toEqual({ title: "React Developer", count: 2 });
    expect(suggestTitles("prompt", jobs)).toEqual([{ title: "Prompt Engineer", count: 2 }]);
    expect(suggestTitles("AI engineering", []).map((s) => s.title)).toEqual(["AI Engineer", "Generative AI Engineer"]);
    expect(suggestTitles("web development", [])[0]!.title).toBe("Web Developer");
    expect(suggestTitles("ai", []).every((s) => /\bAI/i.test(s.title))).toBe(true);
    expect(suggestTitles("wizard", jobs)).toEqual([]);
    expect(suggestTitles("fullstack", [])[0]!.title).toMatch(/Full Stack/);
    expect(suggestTitles("", jobs)).toHaveLength(8);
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
    expect(scrubIdentifiers("linkedin.com/in/someone github.com/x me-site.vercel.app Node.js Next.js")).toBe("[link] [link] [link] Node.js Next.js");
  });
});
