"use client"

import { useQueryClient } from "@tanstack/react-query"
import { ArrowLeftIcon, ArrowRightIcon, EyeOffIcon, FileIcon, FileXIcon, PencilIcon, ShieldIcon, SparklesIcon, TriangleAlertIcon, UploadIcon } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import * as React from "react"

import { cvFileError, DropZone } from "@/components/shared/drop-zone"
import { EmptyState } from "@/components/shared/empty-state"
import { LinkSpinner } from "@/components/shared/link-spinner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { useAiAllowance } from "@/features/ai/use-ai-allowance"
import { errorMessage } from "@/features/auth/messages"
import { ApiError } from "@/lib/api/client"
import { uploadCv } from "@/lib/api/endpoints"
import { keys, useProfile } from "@/lib/api/queries"
import { PageIntro } from "./onboarding-shell"

const consents = [
  ["removed", "I have removed my name, phone, email, address and other identifying details."],
  ["training", "I understand my CV text may be used for AI model training, and I agree."],
] as const

export function CvUpload() {
  const router = useRouter()
  const client = useQueryClient()
  const replace = useSearchParams().get("replace") === "1"
  const suffix = replace ? "?replace=1" : ""
  const [agreed, setAgreed] = React.useState({ removed: false, training: false })
  const [file, setFile] = React.useState<File | null>(null)
  const [progress, setProgress] = React.useState(0)
  const [error, setError] = React.useState<{ message: string; unreadable: boolean } | null>(null)
  const abort = React.useRef<AbortController | null>(null)
  const allowance = useAiAllowance("cv")
  const ready = agreed.removed && agreed.training && !allowance.blocked
  const busy = Boolean(file) && !error
  const profile = useProfile().data
  // Where "Back" goes: someone with a confirmed profile came here from inside the app.
  const home = replace ? "/settings" : profile?.confirmedAt ? "/jobs" : null

  // Leaving the page (for example through a step) cancels an upload in progress.
  React.useEffect(() => () => abort.current?.abort(), [])

  async function start(chosen: File) {
    const invalid = cvFileError(chosen)
    if (invalid) return setError({ message: invalid, unreadable: false })
    setError(null)
    setFile(chosen)
    setProgress(0)
    abort.current = new AbortController()
    try {
      const { profile } = await uploadCv(chosen, setProgress, abort.current.signal)
      client.setQueryData(keys.profile, profile)
      void allowance.refresh()
      await client.invalidateQueries({ queryKey: keys.me })
      router.push(`/onboarding/profile${suffix}`)
    } catch (err) {
      void allowance.refresh()
      if ((err as Error).name === "AbortError") return setFile(null)
      setError({ message: errorMessage(err), unreadable: err instanceof ApiError && err.code === "CV_UNREADABLE" })
      setFile(null)
    }
  }

  const manual = (
    <Button variant="outline" asChild>
      <Link href={`/onboarding/profile?manual=1${replace ? "&replace=1" : ""}`}>
        <LinkSpinner>
          <PencilIcon />
        </LinkSpinner>
        Fill in manually
      </Link>
    </Button>
  )

  return (
    <>
      <PageIntro title={replace ? "Replace your CV" : "Upload your CV"}>
        {replace
          ? "We'll read the new file and ask you to review the details. Your preferences stay as they are."
          : "We read your skills, job titles and experience once, then use them to match jobs. You can edit everything on the next step."}
      </PageIntro>

      <Alert variant="info" role="note">
        <ShieldIcon />
        <AlertTitle>First, remove personal details from your CV</AlertTitle>
        <AlertDescription>
          <ul className="my-1 grid gap-1">
            {["Your name", "Phone number and email", "Home address", "Photo, date of birth, ID numbers and links to personal profiles"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <EyeOffIcon className="size-3.5" aria-hidden /> {item}
              </li>
            ))}
          </ul>
          We only need skills, job titles and work history.
        </AlertDescription>
      </Alert>
      <Alert variant="warning" role="note">
        <SparklesIcon />
        <AlertTitle>Your CV is read by a free-tier AI service</AlertTitle>
        <AlertDescription>Text sent to it may be used to train its models. If you&apos;d rather not, fill in your details manually.</AlertDescription>
      </Alert>

      {error?.unreadable ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={FileXIcon}
              tone="destructive"
              title="We couldn't read this CV"
              actions={
                <>
                  <Button onClick={() => setError(null)}>
                    <UploadIcon /> Upload another file
                  </Button>
                  {manual}
                </>
              }
            >
              It may be a scanned image or password-protected. Upload a text-based PDF or DOCX, or fill in your details yourself.
            </EmptyState>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="grid gap-4">
            {consents.map(([key, label]) => (
              <Field key={key} orientation="horizontal">
                <Checkbox id={key} checked={agreed[key]} disabled={busy} onCheckedChange={(v) => setAgreed((a) => ({ ...a, [key]: v === true }))} />
                <FieldLabel htmlFor={key} className="font-normal">
                  {label}
                </FieldLabel>
              </Field>
            ))}

            {error && (
              <Alert variant="destructive">
                <TriangleAlertIcon />
                <AlertDescription>{error.message}</AlertDescription>
              </Alert>
            )}

            {!file ? (
              <>
                <DropZone disabled={!ready} onFile={start} />
                {!(agreed.removed && agreed.training) && <p className="text-center text-xs text-muted-foreground">Tick both boxes to upload</p>}
                {allowance.message && <p className="text-center text-xs text-muted-foreground">AI CV reading: {allowance.message}</p>}
              </>
            ) : (
              <>
                <div className="grid gap-2 rounded-lg border bg-card p-3.5">
                  <div className="flex items-center gap-3">
                    <FileIcon className="size-4 text-muted-foreground" aria-hidden />
                    <span className="flex-1 truncate font-medium">{file.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{Math.max(1, Math.round(file.size / 1024))} KB</span>
                    {progress < 100 && (
                      <Button variant="ghost" size="sm" onClick={() => abort.current?.abort()}>
                        Cancel
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{progress < 100 ? `Uploading… ${progress}%` : "Uploaded"}</p>
                  <Progress value={progress} aria-label="Upload progress" className="[&>[data-slot=progress-indicator]]:bg-brand" />
                </div>
                {progress === 100 && (
                  <div role="status" className="flex gap-3 rounded-lg bg-brand-soft p-3.5 text-brand-ink">
                    <Spinner className="mt-0.5" />
                    <div>
                      <p className="font-medium">AI is reading your CV…</p>
                      <p className="text-[13px]">This usually takes 10-20 seconds.</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {home && (
          <Button variant="ghost" className="mr-auto" asChild>
            <Link href={home}>
              <LinkSpinner>
                <ArrowLeftIcon aria-hidden />
              </LinkSpinner>
              {home === "/jobs" ? "Back to jobs" : "Back"}
            </Link>
          </Button>
        )}
        {!error?.unreadable && !busy && (
          <>
            <span className="text-[13px] text-muted-foreground">Don&apos;t want to upload?</span>
            {manual}
          </>
        )}
        {profile && !busy && (
          <Button asChild>
            <Link href={`/onboarding/profile${suffix}`}>
              Review current profile
              <LinkSpinner>
                <ArrowRightIcon aria-hidden />
              </LinkSpinner>
            </Link>
          </Button>
        )}
      </div>
    </>
  )
}
