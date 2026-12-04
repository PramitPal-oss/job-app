export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfter?: number
  ) {
    super(message)
    this.name = "ApiError"
  }
}

const offlineError = () => new ApiError(0, "NETWORK", "Can't reach the server. Check your connection.")

export function toApiError(status: number, body: unknown) {
  const error = (body as { error?: { code?: string; message?: string; retryAfter?: number } } | null)?.error
  return new ApiError(status, error?.code ?? "UNKNOWN", error?.message ?? "Something went wrong", error?.retryAfter)
}

async function send(path: string, init: RequestInit) {
  const headers = new Headers(init.headers)
  // Required by the API's CSRF check on writes.
  if (init.method && init.method !== "GET") headers.set("X-CSRF-Protection", "1")
  try {
    // Auth is by HttpOnly cookies only; no token is ever readable or stored here.
    return await fetch(`${API_URL}${path}`, { ...init, headers, credentials: "include" })
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err
    throw offlineError()
  }
}

let refreshing: Promise<boolean> | null = null
let lastRefresh = 0

/**
 * One refresh at a time. Replaying a rotated refresh token signs the user out, so tabs also
 * take turns (Web Locks) and skip if another tab refreshed meanwhile.
 */
function refreshSession(requestStarted: number) {
  if (lastRefresh > requestStarted) return Promise.resolve(true)
  refreshing ??= (async () => {
    const run = async () => {
      const other = Number(globalThis.localStorage?.getItem("jt-refreshed-at") ?? 0)
      if (other > requestStarted) return true
      const res = await send("/auth/refresh", { method: "POST" })
      if (res.ok) {
        lastRefresh = Date.now()
        globalThis.localStorage?.setItem("jt-refreshed-at", String(lastRefresh))
      }
      return res.ok
    }
    return globalThis.navigator?.locks ? await navigator.locks.request("jt-refresh", run) : await run()
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

type Options = { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; signal?: AbortSignal }

export async function api<T = void>(path: string, { method = "GET", body, signal }: Options = {}): Promise<T> {
  const init: RequestInit = { method, signal }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
    init.headers = { "Content-Type": "application/json" }
  }
  const started = Date.now()
  let res = await send(path, init)
  // Try one refresh, then give up. The sign-in routes themselves are never retried.
  if (res.status === 401 && !path.startsWith("/auth/") && (await refreshSession(started))) {
    res = await send(path, init)
  }
  const data = res.status === 204 ? undefined : await res.json().catch(() => null)
  if (!res.ok) throw toApiError(res.status, data)
  return data as T
}

/** XMLHttpRequest, because fetch cannot report upload progress. */
export function uploadFile<T>(path: string, file: File, onProgress: (percent: number) => void, signal: AbortSignal, fields: Record<string, string> = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", `${API_URL}${path}`)
    xhr.withCredentials = true
    xhr.setRequestHeader("X-CSRF-Protection", "1")
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.upload.onload = () => onProgress(100)
    xhr.onload = () => {
      let body: unknown = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as T)
      else reject(toApiError(xhr.status, body))
    }
    xhr.onerror = () => reject(offlineError())
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"))
    signal.addEventListener("abort", () => xhr.abort())
    const form = new FormData()
    // Fields go before the file, so the server has them while it reads it.
    for (const [name, value] of Object.entries(fields)) form.append(name, value)
    form.append("file", file)
    xhr.send(form)
  })
}
