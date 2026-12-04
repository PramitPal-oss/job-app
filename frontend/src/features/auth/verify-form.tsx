"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { ClockIcon, LockIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as React from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import { ApiError } from "@/lib/api/client"
import { requestOtp, verifyOtp } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import { clock } from "@/lib/format"
import { useCountdown } from "@/lib/hooks"
import { cn } from "@/lib/utils"
import { errorMessage } from "./messages"
import { clearOtpSession, saveOtpSession, type OtpSession } from "./otp-session"

const MAX_ATTEMPTS = 5

export function VerifyForm({ initial }: { initial: OtpSession }) {
  const router = useRouter()
  const client = useQueryClient()
  const [session, setSession] = React.useState(initial)
  const [code, setCode] = React.useState("")
  const [wrong, setWrong] = React.useState(0)
  const [state, setState] = React.useState<"typing" | "wrong" | "expired" | "locked">("typing")
  const expiresIn = useCountdown(session.expiresAt)
  const resendIn = useCountdown(session.resendAt)

  const expired = state === "expired" || expiresIn === 0
  const locked = state === "locked"

  const verify = useMutation({
    mutationFn: (value: string) => verifyOtp(session.email, value),
    onSuccess: ({ user }) => {
      clearOtpSession()
      client.clear()
      client.setQueryData(keys.me, user)
      router.replace(user.profileConfirmed ? "/jobs" : "/onboarding/cv")
    },
    onError: (error) => {
      const kind = error instanceof ApiError ? error.code : ""
      if (kind === "OTP_EXPIRED") return setState("expired")
      if (kind === "TOO_MANY_ATTEMPTS") return setState("locked")
      if (kind === "OTP_INVALID") {
        // Counted here for the message only; the server enforces the real limit.
        setWrong((n) => n + 1)
        setState("wrong")
        setCode("")
      }
    },
  })

  const resend = useMutation({
    mutationFn: () => requestOtp(session.email),
    onSuccess: ({ expiresIn, resendIn }) => {
      setSession(saveOtpSession(session.email, expiresIn, resendIn))
      setCode("")
      setWrong(0)
      setState("typing")
      verify.reset()
    },
  })

  function submit(value: string) {
    if (value.length === 6 && !expired && !locked && !verify.isPending) verify.mutate(value)
  }

  const left = Math.max(0, MAX_ATTEMPTS - wrong)
  const otherError =
    resend.error ?? (verify.error instanceof ApiError && !["OTP_INVALID", "OTP_EXPIRED", "TOO_MANY_ATTEMPTS"].includes(verify.error.code) ? verify.error : null)

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        submit(code)
      }}
    >
      <div className="grid gap-1">
        <h1 className="text-lg font-semibold tracking-tight">Check your email</h1>
        <p className="text-muted-foreground">
          We sent a 6-digit code to <strong className="break-all text-foreground">{session.email}</strong>.
        </p>
      </div>

      <InputOTP
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
        value={code}
        onChange={(value) => {
          setCode(value)
          if (state === "wrong") setState("typing")
        }}
        onComplete={submit}
        disabled={locked}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="6-digit code"
        aria-invalid={state === "wrong" || expired}
        aria-describedby="otp-status"
      >
        <InputOTPGroup className="gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <InputOTPSlot
              key={i}
              index={i}
              aria-invalid={state === "wrong" || expired}
              className={cn("h-14 w-11 rounded-md border bg-card font-mono text-[22px] sm:w-12", locked && "bg-muted")}
            />
          ))}
        </InputOTPGroup>
      </InputOTP>

      {/* Always present, so changes are announced to screen readers. */}
      <div id="otp-status" aria-live="polite" className="grid gap-2 text-[13px]">
        {wrong > 0 && !locked && !expired && (
          <p className="flex items-center gap-1.5 text-destructive-ink">
            <TriangleAlertIcon className="size-3.5" aria-hidden />
            That code doesn&apos;t match. {left} {left === 1 ? "attempt" : "attempts"} left.
          </p>
        )}
        {expired && !locked && (
          <p className="flex items-center gap-1.5 text-destructive-ink">
            <ClockIcon className="size-3.5" aria-hidden />
            This code expired. Codes last 5 minutes.
          </p>
        )}
      </div>

      {locked && (
        <Alert variant="destructive">
          <LockIcon />
          <AlertTitle>Too many attempts</AlertTitle>
          <AlertDescription>Request a new code.</AlertDescription>
        </Alert>
      )}
      {otherError && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{errorMessage(otherError)}</AlertDescription>
        </Alert>
      )}

      {!expired && !locked && (
        <>
          <p className="text-[13px] text-muted-foreground">
            Code expires in <span className="font-mono text-foreground">{clock(expiresIn)}</span>
          </p>
          <Button type="submit" disabled={code.length < 6 || verify.isPending || verify.isSuccess}>
            {(verify.isPending || verify.isSuccess) && <Spinner />}
            {verify.isPending || verify.isSuccess ? "Checking…" : "Verify"}
          </Button>
        </>
      )}
      <Button
        type="button"
        variant={expired || locked ? "default" : "outline"}
        disabled={resendIn > 0 || resend.isPending}
        onClick={() => resend.mutate()}
      >
        {resend.isPending && <Spinner />}
        {resendIn > 0 ? `Resend code in ${clock(resendIn)}` : expired || locked ? "Send a new code" : "Resend code"}
      </Button>
      <Button variant="link" className="justify-self-start px-1" asChild>
        <Link href="/login">Change email</Link>
      </Button>
    </form>
  )
}
