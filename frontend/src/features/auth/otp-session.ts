// What the /verify screen needs. Kept out of the URL so the email never lands in history or logs.
export type OtpSession = { email: string; expiresAt: number; resendAt: number }

const KEY = "jt-otp"

export function saveOtpSession(email: string, expiresIn: number, resendIn: number) {
  const session: OtpSession = { email, expiresAt: Date.now() + expiresIn * 1000, resendAt: Date.now() + resendIn * 1000 }
  sessionStorage.setItem(KEY, JSON.stringify(session))
  return session
}

export function readOtpSession(): OtpSession | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null")
  } catch {
    return null
  }
}

export const clearOtpSession = () => sessionStorage.removeItem(KEY)
