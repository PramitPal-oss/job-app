import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { api, API_URL } from "@/lib/api/client"
import { getProfile } from "@/lib/api/endpoints"
import { server } from "@/mocks/server"

const unauthorized = () => HttpResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in" } }, { status: 401 })

describe("API client", () => {
  it("refreshes once for parallel 401s, then retries", async () => {
    let refreshes = 0
    let valid = false
    server.use(
      http.get(`${API_URL}/thing`, () => (valid ? HttpResponse.json({ ok: true }) : unauthorized())),
      http.post(`${API_URL}/auth/refresh`, ({ request }) => {
        expect(request.headers.get("x-csrf-protection")).toBe("1")
        refreshes += 1
        valid = true
        return new HttpResponse(null, { status: 204 })
      })
    )
    await expect(Promise.all([api("/thing"), api("/thing"), api("/thing")])).resolves.toHaveLength(3)
    expect(refreshes).toBe(1)
  })

  it("gives up after one failed refresh", async () => {
    let calls = 0
    localStorage.clear()
    server.use(
      http.get(`${API_URL}/thing`, () => {
        calls += 1
        return unauthorized()
      }),
      http.post(`${API_URL}/auth/refresh`, unauthorized)
    )
    await new Promise((r) => setTimeout(r, 5))
    await expect(api("/thing")).rejects.toMatchObject({ status: 401, code: "UNAUTHENTICATED" })
    expect(calls).toBe(1)
  })

  it("surfaces the error shape, and treats a missing profile as null", async () => {
    server.use(
      http.get(`${API_URL}/thing`, () => HttpResponse.json({ error: { code: "RATE_LIMITED", message: "Slow down", retryAfter: 30 } }, { status: 429 })),
      http.get(`${API_URL}/profile`, () => HttpResponse.json({ error: { code: "PROFILE_NOT_FOUND", message: "None" } }, { status: 404 }))
    )
    await expect(api("/thing")).rejects.toMatchObject({ code: "RATE_LIMITED", retryAfter: 30 })
    await expect(getProfile()).resolves.toBeNull()
  })
})
