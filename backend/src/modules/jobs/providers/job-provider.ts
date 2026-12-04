import type { WorkMode } from "../../preferences/entities/preference.entity";

/** The one internal job format. Every provider maps into this. */
export type ProviderJob = {
  title: string;
  company: string;
  location: string | null;
  workMode: WorkMode | null;
  description: string;
  postedAt: Date | null;
  sources: { platform: string; externalId: string; url: string }[];
};

export type SearchQuery = { title: string; location: string | null };
export type SearchPage = { jobs: ProviderJob[]; cursor: string | null };

/** Add a source by implementing this and registering it in container.ts. */
export interface JobProvider {
  readonly name: "jsearch";
  readonly configured: boolean;
  /** Exactly one billable request, so the caller can count it. */
  searchPage(query: SearchQuery, cursor: string | null): Promise<SearchPage>;
}
