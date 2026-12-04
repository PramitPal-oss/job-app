// Remembers a job whose link was opened, to ask "Did you apply?" on return.
export type OpenedJob = { id: string; title: string; company: string; location: string | null; source: string }

const PENDING = "jt-opened-job"
const ASKED = "jt-asked-jobs"

const asked = (): string[] => JSON.parse(sessionStorage.getItem(ASKED) ?? "[]")

export function rememberOpened(job: OpenedJob) {
  // Once per job per session.
  if (!asked().includes(job.id)) localStorage.setItem(PENDING, JSON.stringify(job))
}

export function takePending(): OpenedJob | null {
  try {
    const job = JSON.parse(localStorage.getItem(PENDING) ?? "null") as OpenedJob | null
    if (!job) return null
    localStorage.removeItem(PENDING)
    if (asked().includes(job.id)) return null
    sessionStorage.setItem(ASKED, JSON.stringify([...asked(), job.id]))
    return job
  } catch {
    return null
  }
}

export function forgetPending(id: string) {
  if (localStorage.getItem(PENDING)?.includes(id)) localStorage.removeItem(PENDING)
}
