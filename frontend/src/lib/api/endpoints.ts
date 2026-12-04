import { api, uploadFile } from "./client"
import type { Dashboard,
  AiLimits, City, CvReview, MarketSkills, TitleSuggestion, JobCounts, JobFacets, JobFilters, JobList, Job, Preferences, Profile, ProfileInput, TrackedJob, TrackedStatus, User,
} from "./types"

export function filterParams(filters: Partial<JobFilters>) {
  const p = new URLSearchParams()
  if (filters.search) p.set("search", filters.search)
  for (const key of ["location", "workMode", "source"] as const) {
    if (filters[key]?.length) p.set(key, filters[key].join(","))
  }
  if (filters.postedWithin) p.set("postedWithin", filters.postedWithin)
  if (filters.sort && filters.sort !== "best") p.set("sort", filters.sort)
  return p
}

export const requestOtp = (email: string) =>
  api<{ expiresIn: number; resendIn: number }>("/auth/request-otp", { method: "POST", body: { email } })
export const verifyOtp = (email: string, code: string) =>
  api<{ user: User }>("/auth/verify-otp", { method: "POST", body: { email, code } })
export const logout = () => api("/auth/logout", { method: "POST" })
export const getMe = () => api<{ user: User }>("/me").then((r) => r.user)

/** null when there is no profile yet. */
export const getProfile = () =>
  api<{ profile: Profile }>("/profile").then(
    (r) => r.profile,
    (err) => {
      if (err.code === "PROFILE_NOT_FOUND") return null
      throw err
    }
  )
export const saveProfile = (input: ProfileInput) => api<{ profile: Profile }>("/profile", { method: "PUT", body: input })
export const writeSummaryWithAi = () => api<{ options: string[] }>("/profile/summary/ai", { method: "POST" }).then((r) => r.options)
export const confirmProfile = () => api<{ profile: Profile }>("/profile/confirm", { method: "POST" })
export const deleteCv = () => api<{ profile: Profile }>("/profile/cv", { method: "DELETE" })
export const deleteProfile = () => api("/profile", { method: "DELETE" })
export async function uploadCv(file: File, onProgress: (percent: number) => void, signal: AbortSignal) {
  await getMe() // renews an expired session before the upload starts
  return uploadFile<{ profile: Profile; notice: string }>("/profile/cv", file, onProgress, signal)
}

export const getCvReview = () => api<{ review: CvReview | null }>("/cv-review").then((r) => r.review)
export async function reviewCv(file: File, onProgress: (percent: number) => void, signal: AbortSignal) {
  await getMe() // renews an expired session before the upload starts
  return uploadFile<{ review: CvReview }>("/cv-review", file, onProgress, signal, { consent: "true" }).then((r) => r.review)
}
export const markReviewItem = (id: string, done: boolean) => api(`/cv-review/items/${id}`, { method: "PUT", body: { done } })
export const deleteCvReview = () => api("/cv-review", { method: "DELETE" })

export const searchCities = (q: string) => api<{ cities: City[] }>(`/locations/cities?q=${encodeURIComponent(q)}`).then((r) => r.cities)

export const suggestTitles = (q: string) => api<{ titles: TitleSuggestion[] }>(`/suggestions/titles?q=${encodeURIComponent(q)}`).then((r) => r.titles)
export const getSearchLimits = () => api<{ queriesPerRefresh: number }>("/preferences").then((r) => r.queriesPerRefresh)

export const suggestTitlesWithAi = () => api<{ titles: string[]; cached: boolean }>("/suggestions/titles/ai", { method: "POST" })
export const getAiLimits = () => api<AiLimits>("/ai/limits")
export const getMarketSkills = () => api<MarketSkills>("/suggestions/skills")

export const getPreferences = () => api<{ preferences: Preferences }>("/preferences").then((r) => r.preferences)
export const savePreferences = (input: Preferences) =>
  api<{ preferences: Preferences }>("/preferences", { method: "PUT", body: input })

export function listJobs(filters: JobFilters, cursor: string | null) {
  const p = filterParams(filters)
  if (cursor) p.set("cursor", cursor)
  return api<JobList>(`/jobs?${p}`)
}
export const getJob = (id: string) => api<{ job: Job }>(`/jobs/${id}`).then((r) => r.job)
export const getDashboard = () => api<Dashboard>("/dashboard")
export const getCounts = () => api<JobCounts>("/jobs/counts")
export const getFacets = (filters: JobFilters) => api<JobFacets>(`/jobs/facets?${filterParams({ ...filters, sort: "best" })}`)
export const refreshJobs = () => api<{ status: string; retryAfter: number }>("/jobs/refresh", { method: "POST" })
export const markJob = (id: string, status: TrackedStatus) => api(`/jobs/${id}/${status}`, { method: "POST" })
export const clearJobStatus = (id: string) => api(`/jobs/${id}/status`, { method: "DELETE" })
export const listTracked = (status: TrackedStatus) => api<{ items: TrackedJob[] }>(`/jobs/${status}`).then((r) => r.items)
