import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthShell } from "@/features/auth/auth-shell"
import { LoginForm } from "@/features/auth/login-form"

export const metadata: Metadata = { title: "Sign in" }

export default function LoginPage() {
  return (
    <AuthShell>
      <div className="grid gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to Job Tracker</h1>
        <p className="text-muted-foreground">
          Enter your email and we&apos;ll send you a 6-digit code. New here? The same step creates your account.
        </p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
