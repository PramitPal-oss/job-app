"use client"

import { useRouter } from "next/navigation"
import * as React from "react"

import { AuthShell } from "./auth-shell"
import { readOtpSession, type OtpSession } from "./otp-session"
import { VerifyForm } from "./verify-form"

export function VerifyScreen() {
  const router = useRouter()
  const [session, setSession] = React.useState<OtpSession | null>(null)

  React.useEffect(() => {
    const saved = readOtpSession()
    if (!saved) return router.replace("/login")
    // sessionStorage only exists in the browser, so it is read after mounting.
    queueMicrotask(() => setSession(saved))
  }, [router])

  return <AuthShell>{session && <VerifyForm initial={session} />}</AuthShell>
}
