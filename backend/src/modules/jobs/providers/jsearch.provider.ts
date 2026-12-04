import { z } from "zod";
import type { Env } from "../../../common/config/env";
import type { JobProvider, ProviderJob, SearchPage, SearchQuery } from "./job-provider";

const str = z.string().nullish();

const rawJob = z.object({
  job_id: z.string().min(1),
  job_title: z.string().min(1),
  employer_name: z.string().min(1),
  job_publisher: str,
  job_apply_link: str,
  apply_options: z.array(z.object({ publisher: str, apply_link: str })).nullish(),
  job_description: str,
  job_is_remote: z.boolean().nullish(),
  job_location: str,
  job_city: str,
  job_state: str,
  job_country: str,
  job_posted_at_datetime_utc: str,
});

const response = z.object({
  data: z.object({ jobs: z.array(z.unknown()), cursor: z.string().nullish() }),
});

// External links end up in the UI: only http(s), never javascript: or data:.
function safeUrl(value: string | null | undefined) {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
}

export function mapJSearchJob(input: unknown): ProviderJob | null {
  const parsed = rawJob.safeParse(input);
  if (!parsed.success) return null; // one bad item must not fail the page
  const j = parsed.data;

  const links = [
    { publisher: j.job_publisher, apply_link: j.job_apply_link },
    ...(j.apply_options ?? []),
  ];
  const sources = new Map<string, ProviderJob["sources"][number]>();
  for (const link of links) {
    const url = safeUrl(link.apply_link);
    const platform = link.publisher?.trim().slice(0, 80);
    if (url && platform && !sources.has(platform.toLowerCase())) {
      sources.set(platform.toLowerCase(), { platform, externalId: j.job_id, url });
    }
  }
  if (sources.size === 0) return null;

  const description = (j.job_description ?? "").slice(0, 20_000);
  const hybrid = /\bhybrid\b/i.test(`${j.job_title} ${description}`);
  const posted = j.job_posted_at_datetime_utc ? new Date(j.job_posted_at_datetime_utc) : null;
  return {
    title: j.job_title.trim().slice(0, 200),
    company: j.employer_name.trim().slice(0, 200),
    location: (j.job_location || [j.job_city, j.job_state, j.job_country].filter(Boolean).join(", "))?.slice(0, 200) || null,
    workMode: j.job_is_remote ? "remote" : hybrid ? "hybrid" : j.job_is_remote === false ? "onsite" : null,
    description,
    postedAt: posted && !Number.isNaN(posted.getTime()) ? posted : null,
    sources: [...sources.values()],
  };
}

export function createJSearchProvider(env: Env, fetchFn: typeof fetch = fetch): JobProvider {
  return {
    name: "jsearch",
    configured: Boolean(env.JSEARCH_API_KEY),

    async searchPage({ title, location }: SearchQuery, cursor): Promise<SearchPage> {
      const url = new URL(`${env.JSEARCH_BASE_URL.replace(/\/$/, "")}/search-v2`);
      const remote = location?.toLowerCase().startsWith("remote") ?? false;
      url.searchParams.set("query", location ? `${title} in ${location}` : title);
      url.searchParams.set("country", env.JSEARCH_COUNTRY);
      url.searchParams.set("num_pages", "1");
      url.searchParams.set("date_posted", "month");
      if (remote) url.searchParams.set("work_from_home", "true");
      if (cursor) url.searchParams.set("cursor", cursor);

      const res = await fetchFn(url, {
        headers: { "x-api-key": env.JSEARCH_API_KEY ?? "" },
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`JSearch responded ${res.status}`);
      const body = response.parse(await res.json());
      return {
        jobs: body.data.jobs.map(mapJSearchJob).filter((j) => j !== null),
        cursor: body.data.cursor ?? null,
      };
    },
  };
}
