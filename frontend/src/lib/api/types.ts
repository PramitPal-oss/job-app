// Mirrors ../../../API_CONTRACT.md
export type User = { id: string; email: string; createdAt: string; profileConfirmed: boolean }

export type WorkMode = "remote" | "hybrid" | "onsite"

export type WorkHistoryItem = { company: string; title: string; location?: string; start?: string; end?: string; summary?: string }
export type EducationItem = { institution: string; degree: string; location?: string; start?: string; end?: string; grade?: string }
export type ProjectItem = { name: string; technologies?: string; description?: string }

export type ProfileInput = {
  headline: string | null
  topSkills: string[]
  skills: string[]
  yearsExperience: number | null
  titles: string[]
  workHistory: WorkHistoryItem[]
  education: EducationItem[]
  projects: ProjectItem[]
  summary: string | null
}

export type Profile = ProfileInput & {
  source: "ai" | "manual"
  confirmedAt: string | null
  profileVersion: number
  cvUploadedAt: string | null
}

export type City = { name: string; state: string }
export type AiFeature = "cv" | "summary" | "titles" | "review"
export type AiLimits = { resetsIn: number; appLimitReached: boolean; features: Record<AiFeature, { used: number; limit: number; cooldown: number }> }
export type TitleSuggestion = { title: string; count: number }
export type MarketSkills = { basedOn: number; skills: { skill: string; count: number }[] }

export type Preferences = {
  titles: string[]
  skills: string[]
  minExperience: number | null
  maxExperience: number | null
  locations: string[]
  workModes: WorkMode[]
  excludeWords: string[]
  noticePeriod: "immediate" | "15" | "30" | "60" | "90" | null
}

export type JobLink = { platform: string; url: string }

export type Job = {
  id: string
  title: string
  company: string
  location: string | null
  workMode: WorkMode | null
  postedAt: string | null
  firstSeenAt: string
  description: string
  score: { value: number; kind: "ai" | "basic"; reason: string } | null
  matchedSkills: string[]
  missingSkills: string[]
  scoreFactors: { label: string; points: number; max: number }[]
  possibleDuplicateOf?: string
  sources: JobLink[]
}

export type TrackedJob = Job & { markedAt: string }
export type TrackedStatus = "applied" | "dismissed"

export type Usage = { used: number; limit: number }

export type JobList = {
  items: Job[]
  nextCursor: string | null
  meta: {
    total: number
    lastUpdatedAt: string | null
    usage: Usage
    aiUsage: Usage
    aiLimitReached: boolean
    lastFetchFailed: boolean
    refreshing: boolean
    refreshCost: number
  }
}

type Counted = { label: string; count: number }[]
export type Dashboard = {
  weeks: { start: string; found: number; applied: number }[]
  firstWeek: boolean
  totalJobs: number
  aiScored: number
  average: number | null
  averagePreviously: number | null
  appliedTotal: number
  strong: { minScore: number; count: number; top: Job[] }
  spread: { below50: number; from50: number; from75: number }
  missingSkills: Counted
  cities: Counted
  sources: Counted
  searches: { used: number; limit: number; resetsOn: string }
}

export type JobCounts = { jobs: number; applied: number; dismissed: number }
export type Facet = { value: string; count: number }
export type JobFacets = { total: number; locations: Facet[]; workModes: Facet[]; sources: Facet[] }

export type PostedWithin = "24h" | "3d" | "7d"

export type JobFilters = {
  search: string
  location: string[]
  workMode: string[]
  source: string[]
  postedWithin: PostedWithin | null
  sort: "best" | "newest"
}

export type ReviewPriority = "high" | "medium" | "low"
export type ReviewItem = {
  id: string
  priority: ReviewPriority
  category: string
  source: "ai" | "basic"
  title: string
  quote: string | null
  where: string | null
  why: string
  rewrite: string
  done: boolean
}
export type CvReview = {
  kind: "ai" | "basic"
  reviewedAt: string
  summary: string | null
  good: string[]
  items: ReviewItem[]
  skills: { label: string; count: number }[]
}
