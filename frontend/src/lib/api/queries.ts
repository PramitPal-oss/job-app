import { useQuery } from "@tanstack/react-query"

import * as endpoints from "./endpoints"
import type { TrackedStatus } from "./types"

export const keys = {
  cvReview: ["cv-review"] as const,
  me: ["me"] as const,
  profile: ["profile"] as const,
  preferences: ["preferences"] as const,
  jobs: ["jobs"] as const,
  jobList: (filters: object) => ["jobs", "list", filters] as const,
  job: (id: string) => ["jobs", "one", id] as const,
  facets: (filters: object) => ["jobs", "facets", filters] as const,
  counts: ["jobs", "counts"] as const,
  // Under "jobs", so applying or dismissing refreshes it.
  dashboard: ["jobs", "dashboard"] as const,
  tracked: (status: TrackedStatus) => ["jobs", "tracked", status] as const,
}

/** A hint only (not a credential): was this browser signed in? Used to word the sign-in page. */
export const SIGNED_IN_HINT = "jt-signed-in"

export const useMe = () =>
  useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      const user = await endpoints.getMe()
      localStorage.setItem(SIGNED_IN_HINT, "1")
      return user
    },
  })
export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: endpoints.getProfile })
export const usePreferences = () => useQuery({ queryKey: keys.preferences, queryFn: endpoints.getPreferences })
export const useCounts = () => useQuery({ queryKey: keys.counts, queryFn: endpoints.getCounts })
