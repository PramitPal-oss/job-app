import { ApiError } from "@/lib/api/client"

export function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return "Something went wrong. Try again."
  if (error.retryAfter && (error.code === "RATE_LIMITED" || error.code === "RESEND_TOO_SOON")) {
    const wait = error.retryAfter < 90 ? `${error.retryAfter} seconds` : `${Math.ceil(error.retryAfter / 60)} minutes`
    return `Too many requests. Try again in ${wait}.`
  }
  return error.message
}
