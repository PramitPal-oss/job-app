"use client"

import { ArrowLeftIcon, FileIcon, FileXIcon, ShieldIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react"
import * as React from "react"

import { cvFileError, DropZone } from "@/components/shared/drop-zone"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"

const card = "grid content-start gap-4 rounded-xl border bg-card p-5 shadow-sm"

type Props = {
  /** Why reviewing isn't possible right now, from the daily allowance. */
  blocked: boolean
  allowance: string | null
  error: { message: string; unreadable: boolean } | null
  onClearError: () => void
  onReview: (file: File) => void
  onBack?: () => void
}

export function Upload({ blocked, allowance, error, onClearError, onReview, onBack }: Props) {
  const [file, setFile] = React.useState<File | null>(null)
  const [consent, setConsent] = React.useState(false)
  const [invalid, setInvalid] = React.useState<string | null>(null)

  function choose(chosen: File) {
    onClearError()
    const problem = cvFileError(chosen)
    setInvalid(problem)
    setFile(problem ? null : chosen)
  }

  const hint = blocked ? allowance : !file ? "Choose a file first." : !consent ? "Tick the box above to continue." : "Takes up to a minute."

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section aria-labelledby="cv-upload" className={card}>
        <h2 id="cv-upload" className="text-sm font-semibold">Upload your CV</h2>
        {error?.unreadable ? (
          <div role="alert" className="grid justify-items-center gap-2 rounded-xl border border-dashed border-border-strong px-4 py-7 text-center">
            <FileXIcon className="size-6 text-destructive-ink" aria-hidden />
            <p className="font-semibold">We couldn&apos;t read this CV</p>
            <p className="max-w-sm text-[13px] text-muted-foreground">
              It may be a scanned image or password-protected. Export your CV as a text-based PDF or DOCX and upload it again. This didn&apos;t use a review.
            </p>
            <Button variant="outline" onClick={() => { setFile(null); onClearError() }}>
              Choose another file
            </Button>
          </div>
        ) : (
          <>
            <DropZone disabled={blocked} onFile={choose} />
            {(invalid || error) && (
              <Alert variant="destructive">
                <TriangleAlertIcon />
                <AlertDescription>{invalid ?? error!.message}</AlertDescription>
              </Alert>
            )}
            {file && (
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <FileIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{file.name}</span>
                  <span className="text-xs text-muted-foreground">{Math.max(1, Math.round(file.size / 1024))} KB · ready to review</span>
                </span>
                <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                  Remove
                </Button>
              </div>
            )}
          </>
        )}
        <Field orientation="horizontal">
          <Checkbox id="cv-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} />
          <FieldLabel htmlFor="cv-consent" className="font-normal">
            I understand how my CV is handled and agree to send its text to the free AI service.
          </FieldLabel>
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" disabled={!file || !consent || blocked} onClick={() => file && onReview(file)}>
            <SparklesIcon aria-hidden /> Review my CV
          </Button>
          <span className="text-xs text-muted-foreground">{hint}</span>
        </div>
        {onBack && (
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={onBack}>
            <ArrowLeftIcon aria-hidden /> Back to your review
          </Button>
        )}
      </section>

      <aside aria-labelledby="cv-privacy" className={card}>
        <h2 id="cv-privacy" className="text-sm font-semibold">How your CV is handled</h2>
        <ul className="grid gap-3 text-[13px]">
          <li className="flex gap-2.5"><ShieldIcon className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden />Your file and its text aren&apos;t stored. Only the review is saved, and it quotes lines from your CV.</li>
          <li className="flex gap-2.5"><ShieldIcon className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden />Before the AI reads it, we remove emails, phone numbers and links we recognise. Names and employers stay in.</li>
          <li className="flex gap-2.5 text-warning-ink"><TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />The free AI service may use the text to train its models.</li>
        </ul>
        <h2 className="border-t pt-4 text-sm font-semibold">What you&apos;ll get</h2>
        <ol className="grid list-decimal gap-2 pl-4 text-[13px] text-muted-foreground">
          <li><b className="text-foreground">What&apos;s already good.</b> A short summary of your CV&apos;s strengths.</li>
          <li><b className="text-foreground">Improvements, most important first.</b> With the line each is about and a rewrite you can copy.</li>
          <li><b className="text-foreground">Skills your matched jobs ask for</b> that your CV doesn&apos;t mention.</li>
        </ol>
      </aside>
    </div>
  )
}
