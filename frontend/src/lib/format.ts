import type { Job, WorkMode } from "@/lib/api/types"

export const workModeLabel: Record<WorkMode, string> = { remote: "Remote", hybrid: "Hybrid", onsite: "Office" }

const dayStart = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())

export function daysAgo(iso: string, now = new Date()) {
  const days = Math.max(0, Math.round((dayStart(now) - dayStart(new Date(iso))) / 86_400_000))
  if (days === 0) return "today"
  if (days === 1) return "yesterday"
  if (days < 7) return `${days} days ago`
  const weeks = Math.floor(days / 7)
  return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`
}

/** Says "Posted" only when the source gave a date. */
export const jobDate = (job: Pick<Job, "postedAt" | "firstSeenAt">, now = new Date()) =>
  job.postedAt ? `Posted ${daysAgo(job.postedAt, now)}` : `Found ${daysAgo(job.firstSeenAt, now)}`

export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

/** "30 Nov" */
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })

export function updatedLabel(iso: string, now = new Date()) {
  const time = new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  return dayStart(new Date(iso)) === dayStart(now) ? `today, ${time}` : `${longDate(iso)}, ${time}`
}

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

export function safeHttpUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol)
  } catch {
    return false
  }
}
