import { delay, http, HttpResponse } from "msw"

import { API_URL } from "@/lib/api/client"
import type { CvReview, Job, Preferences, Profile, ProfileInput } from "@/lib/api/types"
import { sampleJobs, sampleReview, samplePreferences, sampleProfile } from "./data"

/**
 * In-memory stand-in for the API. Code 123456 signs in; 000000 is "expired".
 * localStorage "jt-mock-scenario": "ai-limit" | "search-limit" | "fetch-failed" | "jobs-error" | "cv-unreadable".
 */
type State = {
  signedIn: boolean
  email: string
  attempts: number
  profile: Profile | null
  preferences: Preferences
  jobs: Job[]
  review?: CvReview | null
  reviews?: number
  status: Record<string, { status: "applied" | "dismissed"; markedAt: string }>
}

export const freshState = (over: Partial<State> = {}): State => ({
  signedIn: false,
  email: "you@example.com",
  attempts: 0,
  profile: null,
  preferences: { titles: [], skills: [], minExperience: null, maxExperience: null, locations: [], workModes: [], excludeWords: [], noticePeriod: null },
  jobs: sampleJobs(),
  status: {},
  ...over,
})

export const onboardedState = () => freshState({ signedIn: true, profile: { ...sampleProfile }, preferences: { ...samplePreferences } })

const STORE = "jt-mock-state"
let state: State = load()

function load(): State {
  const saved = globalThis.sessionStorage?.getItem(STORE)
  return saved ? JSON.parse(saved) : freshState()
}
const save = () => globalThis.sessionStorage?.setItem(STORE, JSON.stringify(state))
export function setMockState(next: State) {
  state = next
  save()
}

const scenario = () => globalThis.localStorage?.getItem("jt-mock-scenario")
const url = (path: string) => `${API_URL}${path}`
const fail = (status: number, code: string, message: string, retryAfter?: number) =>
  HttpResponse.json({ error: { code, message, retryAfter } }, { status })
const done = () => {
  save()
  return new HttpResponse(null, { status: 204 })
}
const authed = () => (state.signedIn ? null : fail(401, "UNAUTHENTICATED", "Sign in first"))
const user = () => ({ id: "u1", email: state.email, createdAt: new Date().toISOString(), profileConfirmed: Boolean(state.profile?.confirmedAt) })

function visible(request: Request) {
  const q = new URL(request.url).searchParams
  const list = (name: string) => q.get(name)?.toLowerCase().split(",") ?? []
  const search = q.get("search")?.toLowerCase()
  const items = state.jobs.filter(
    (j) =>
      !state.status[j.id] &&
      (!search || `${j.title} ${j.company} ${j.description}`.toLowerCase().includes(search)) &&
      (!list("location").length || list("location").some((l) => j.location?.toLowerCase().includes(l))) &&
      (!list("workMode").length || list("workMode").includes((j.workMode ?? "").toLowerCase())) &&
      (!list("source").length || j.sources.some((s) => list("source").includes(s.platform.toLowerCase())))
  )
  return items.sort((a, b) =>
    q.get("sort") === "newest" ? (b.postedAt ?? b.firstSeenAt).localeCompare(a.postedAt ?? a.firstSeenAt) : (b.score?.value ?? 0) - (a.score?.value ?? 0)
  )
}

function counted(values: string[]) {
  const map = new Map<string, number>()
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1)
  return [...map].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count)
}

export const handlers = [
  http.post(url("/auth/request-otp"), async () => {
    state.attempts = 0
    save()
    return HttpResponse.json({ expiresIn: 300, resendIn: 60 })
  }),
  http.post(url("/auth/verify-otp"), async ({ request }) => {
    const { email, code } = (await request.json()) as { email: string; code: string }
    if (code === "000000") return fail(400, "OTP_EXPIRED", "This code has expired. Request a new one.")
    if (code !== "123456") {
      state.attempts += 1
      save()
      return state.attempts >= 5
        ? fail(429, "TOO_MANY_ATTEMPTS", "Too many attempts. Request a new code.")
        : fail(400, "OTP_INVALID", "That code isn't right")
    }
    state.signedIn = true
    state.email = email
    save()
    return HttpResponse.json({ user: user() })
  }),
  http.post(url("/auth/refresh"), () => authed() ?? done()),
  http.post(url("/auth/logout"), () => {
    state.signedIn = false
    return done()
  }),
  http.get(url("/me"), () => authed() ?? HttpResponse.json({ user: user() })),

  http.get(url("/profile"), () => authed() ?? (state.profile ? HttpResponse.json({ profile: state.profile }) : fail(404, "PROFILE_NOT_FOUND", "No profile yet"))),
  http.put(url("/profile"), async ({ request }) => {
    const input = (await request.json()) as ProfileInput
    state.profile = { ...input, source: "manual", confirmedAt: state.profile?.confirmedAt ?? null, cvUploadedAt: state.profile?.cvUploadedAt ?? null, profileVersion: (state.profile?.profileVersion ?? 0) + 1 }
    save()
    return HttpResponse.json({ profile: state.profile })
  }),
  http.post(url("/profile/summary/ai"), () => HttpResponse.json({ options: ["Full stack engineer building TypeScript and React apps, who cut load time by 40%.", "TypeScript developer with 3 years across React and Node.js."] })),
  http.post(url("/profile/confirm"), () => {
    if (!state.profile) return fail(404, "PROFILE_NOT_FOUND", "No profile yet")
    state.profile.confirmedAt = new Date().toISOString()
    save()
    return HttpResponse.json({ profile: state.profile })
  }),
  http.post(url("/profile/cv"), async () => {
    await delay(600)
    if (scenario() === "cv-unreadable") return fail(422, "CV_UNREADABLE", "We couldn't read this CV.")
    state.profile = { ...sampleProfile, confirmedAt: null, cvUploadedAt: new Date().toISOString() }
    save()
    return HttpResponse.json({ profile: state.profile, notice: "" }, { status: 201 })
  }),
  http.delete(url("/profile/cv"), () => {
    if (state.profile) state.profile.cvUploadedAt = null
    save()
    return HttpResponse.json({ profile: state.profile })
  }),
  http.delete(url("/profile"), () => {
    state.profile = null
    return done()
  }),

  http.get(url("/locations/cities"), ({ request }) => {
    const q = new URL(request.url).searchParams.get("q")?.toLowerCase() ?? ""
    const cities = [["Mumbai", "Maharashtra"], ["Bengaluru", "Karnataka"], ["Kolkata", "West Bengal"], ["Pune", "Maharashtra"]]
    return HttpResponse.json({ country: "IN", cities: cities.filter(([n]) => n!.toLowerCase().startsWith(q)).map(([name, state]) => ({ name, state })) })
  }),

  http.get(url("/suggestions/titles"), ({ request }) => {
    const q = new URL(request.url).searchParams.get("q")?.toLowerCase() ?? ""
    const all = [["Frontend Developer", 5], ["Full Stack Developer", 2], ["Backend Developer", 0], ["React Developer", 0]] as const
    return HttpResponse.json({ titles: all.filter(([t]) => t.toLowerCase().includes(q)).map(([title, count]) => ({ title, count })) })
  }),

  http.post(url("/suggestions/titles/ai"), () => HttpResponse.json({ titles: ["Backend Developer", "AI Engineer"], cached: false })),
  http.get(url("/suggestions/skills"), () => HttpResponse.json({ basedOn: 12, skills: [{ skill: "AWS", count: 5 }, { skill: "Kafka", count: 2 }] })),

  // Scenario "ai-spent": every AI button is used up for today.
  http.get(url("/ai/limits"), () => {
    const spent = scenario() === "ai-spent"
    const feature = (limit: number) => ({ used: spent ? limit : 1, limit, cooldown: 0 })
    return HttpResponse.json({ resetsIn: 5 * 3600 + 12 * 60, appLimitReached: false, features: { cv: feature(5), summary: feature(5), titles: feature(3), review: { used: spent ? 2 : state.reviews ?? 0, limit: 2, cooldown: 0 } } })
  }),

  http.get(url("/cv-review"), () => authed() ?? HttpResponse.json({ review: state.review ?? null })),
  http.post(url("/cv-review"), async () => {
    await delay(300)
    if (scenario() === "cv-unreadable") return fail(422, "CV_UNREADABLE", "We couldn't read this CV.")
    state.review = sampleReview()
    state.reviews = (state.reviews ?? 0) + 1
    save()
    return HttpResponse.json({ review: state.review }, { status: 201 })
  }),
  http.put(url("/cv-review/items/:id"), async ({ params, request }) => {
    const item = state.review?.items.find((i) => i.id === params.id)
    if (item) item.done = ((await request.json()) as { done: boolean }).done
    return done()
  }),
  http.delete(url("/cv-review"), () => {
    state.review = null
    return done()
  }),

  http.get(url("/preferences"), () => authed() ?? HttpResponse.json({ preferences: state.preferences, queriesPerRefresh: 6 })),
  http.put(url("/preferences"), async ({ request }) => {
    state.preferences = (await request.json()) as Preferences
    save()
    return HttpResponse.json({ preferences: state.preferences })
  }),

  http.get(url("/jobs"), ({ request }) => {
    if (scenario() === "jobs-error") return fail(500, "INTERNAL_ERROR", "Something went wrong")
    const items = visible(request)
    const full = scenario() === "search-limit"
    return (
      authed() ??
      HttpResponse.json({
        items,
        nextCursor: null,
        meta: {
          total: items.length,
          lastUpdatedAt: new Date().toISOString(),
          usage: { used: full ? 200 : 4, limit: 200 },
          aiUsage: { used: scenario() === "ai-limit" ? 50 : 7, limit: 50 },
          aiLimitReached: scenario() === "ai-limit",
          lastFetchFailed: scenario() === "fetch-failed",
          refreshing: false,
          refreshCost: full ? 0 : 3,
        },
      })
    )
  }),
  http.get(url("/dashboard"), () => {
    const jobs = state.jobs
    const score = (j: Job) => j.score?.value ?? 0
    const strong = jobs.filter((j) => score(j) >= 75 && !state.status[j.id]).sort((a, b) => score(b) - score(a))
    const applied = Object.values(state.status).filter((s) => s.status === "applied").length
    const monday = new Date()
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    const found = [22, 31, 18, 27, 35, 24, 29, jobs.length]
    const labelled = (values: string[]) => counted(values).map(({ value, count }) => ({ label: value, count }))
    return HttpResponse.json({
      weeks: found.map((n, i) => ({ start: new Date(monday.getTime() - (7 - i) * 7 * 86_400_000).toISOString().slice(0, 10), found: n, applied: i === 7 ? applied : [1, 0, 2, 3, 1, 4, 2][i] })),
      firstWeek: false,
      totalJobs: jobs.length,
      aiScored: jobs.filter((j) => j.score?.kind === "ai").length,
      average: jobs.length ? Math.round(jobs.reduce((sum, j) => sum + score(j), 0) / jobs.length) : null,
      averagePreviously: 72,
      appliedTotal: 13 + applied,
      strong: { minScore: 75, count: strong.length, top: strong.slice(0, 5) },
      spread: { below50: jobs.filter((j) => score(j) < 50).length, from50: jobs.filter((j) => score(j) >= 50 && score(j) < 75).length, from75: jobs.filter((j) => score(j) >= 75).length },
      missingSkills: labelled(jobs.flatMap((j) => j.missingSkills)),
      cities: labelled(jobs.flatMap((j) => (j.location ? [j.location] : []))),
      sources: labelled(jobs.flatMap((j) => j.sources.map((s) => s.platform))),
      searches: { used: 4, limit: 200, resetsOn: "2027-01-01" },
    })
  }),
  http.get(url("/jobs/counts"), () => {
    const statuses = Object.values(state.status)
    return HttpResponse.json({
      jobs: state.jobs.length - statuses.length,
      applied: statuses.filter((s) => s.status === "applied").length,
      dismissed: statuses.filter((s) => s.status === "dismissed").length,
    })
  }),
  http.get(url("/jobs/facets"), ({ request }) => {
    const items = visible(request)
    return HttpResponse.json({
      total: items.length,
      locations: counted(items.flatMap((j) => (j.location ? [j.location] : []))),
      workModes: counted(items.flatMap((j) => (j.workMode ? [j.workMode] : []))),
      sources: counted(items.flatMap((j) => j.sources.map((s) => s.platform))),
    })
  }),
  http.post(url("/jobs/refresh"), () => HttpResponse.json({ status: "queued", retryAfter: 900 }, { status: 202 })),
  ...(["applied", "dismissed"] as const).flatMap((status) => [
    http.get(url(`/jobs/${status}`), () =>
      HttpResponse.json({
        items: state.jobs.filter((j) => state.status[j.id]?.status === status).map((j) => ({ ...j, markedAt: state.status[j.id]!.markedAt })),
      })
    ),
    http.post(url(`/jobs/:id/${status}`), ({ params }) => {
      state.status[params.id as string] = { status, markedAt: new Date().toISOString() }
      return done()
    }),
  ]),
  http.delete(url("/jobs/:id/status"), ({ params }) => {
    delete state.status[params.id as string]
    return done()
  }),
  http.get(url("/jobs/:id"), ({ params }) => {
    const found = state.jobs.find((j) => j.id === params.id)
    return found ? HttpResponse.json({ job: found }) : fail(404, "JOB_NOT_FOUND", "Job not found")
  }),
]
