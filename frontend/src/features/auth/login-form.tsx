"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { InfoIcon, TriangleAlertIcon } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { requestOtp } from "@/lib/api/endpoints"
import { errorMessage } from "./messages"
import { saveOtpSession } from "./otp-session"

const schema = z.object({ email: z.string().trim().pipe(z.email("Enter a full email address, like name@example.com.")) })

export function LoginForm() {
  const router = useRouter()
  const expired = useSearchParams().get("expired")
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: "" } })
  const send = useMutation({
    mutationFn: ({ email }: { email: string }) => requestOtp(email),
    onSuccess: ({ expiresIn, resendIn }, { email }) => {
      saveOtpSession(email.toLowerCase(), expiresIn, resendIn)
      router.push("/verify")
    },
  })
  const error = form.formState.errors.email?.message
  const sending = send.isPending || send.isSuccess

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => send.mutate(values))}>
      <FieldGroup>
        {expired && (
          <Alert variant="info" role="status">
            <InfoIcon />
            <AlertDescription>Your session ended. Sign in again.</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={Boolean(error)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="text-base md:text-sm"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "email-error" : undefined}
            {...form.register("email")}
          />
          {error && (
            <FieldError id="email-error" className="flex items-center gap-1.5">
              <TriangleAlertIcon className="size-3.5" aria-hidden />
              {error}
            </FieldError>
          )}
        </Field>
        {send.isError && (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertDescription>{errorMessage(send.error)}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={sending} aria-busy={sending}>
          {sending && <Spinner />}
          {sending ? "Sending code…" : "Send code"}
        </Button>
        <p className="text-[13px] text-muted-foreground">We use your email only to sign you in. No passwords.</p>
      </FieldGroup>
    </form>
  )
}
