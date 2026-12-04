"use client"

import { CvReviewEntry } from "@/features/cv-review/entry"
import { LogOutIcon, ShieldIcon, Trash2Icon, UploadIcon } from "lucide-react"
import Link from "next/link"

import { LinkSpinner } from "@/components/shared/link-spinner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ThemeToggle } from "@/features/theme/theme-toggle"
import type { Profile } from "@/lib/api/types"
import { longDate } from "@/lib/format"
import { Confirm } from "./confirm"
import { Section } from "./section"

type Props = {
  profile: Profile
  years: string
  busy: { cv: boolean; details: boolean; logout: boolean }
  onDeleteCv: () => void
  onDeleteDetails: () => void
  onLogout: () => void
}

export function DataTab({ profile, years, busy, onDeleteCv, onDeleteDetails, onLogout }: Props) {
  const uploaded = profile.cvUploadedAt
  const facts = [
    [profile.skills.length, "skills"],
    [profile.workHistory.length, "roles"],
    [years || "–", "years"],
    [profile.projects.length, "projects"],
  ] as const

  const dangerRow = "flex flex-wrap items-center justify-between gap-3 border-t p-4 first:border-t-0"
  const outlineDanger = "border-destructive/40 text-destructive-ink hover:bg-destructive-soft"

  return (
    <>
      <Section id="cv" title="Your CV" help="We read it once to fill your profile. The file itself is never kept.">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 rounded-lg border bg-card p-4 shadow-sm">
          <span aria-hidden className="grid h-[52px] w-11 place-items-center rounded-md border bg-muted font-mono text-[10px] font-semibold text-muted-foreground">
            {uploaded ? "CV" : "—"}
          </span>
          <div>
            <p className="text-sm font-semibold">{uploaded ? "Your CV" : "No CV on file"}</p>
            <p className="text-[13px] text-muted-foreground">{uploaded ? `Uploaded and read by AI on ${longDate(uploaded)}` : "Your profile details are still used for matching."}</p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/onboarding/cv?replace=1">
              <LinkSpinner>
                <UploadIcon aria-hidden />
              </LinkSpinner>
              {uploaded ? "Replace" : "Upload"}
            </Link>
          </Button>
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
          {facts.map(([value, label]) => (
            <div key={label} className="grid bg-card px-4 py-3">
              <dt className="order-2 text-xs text-muted-foreground">{label} in your profile</dt>
              <dd className="font-mono text-xl font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <CvReviewEntry />
      </Section>

      <Section id="privacy" title="Privacy" help="What happens to your CV text.">
        <Alert variant="info" role="note">
          <ShieldIcon />
          <AlertTitle>Read by a free-tier AI service</AlertTitle>
          <AlertDescription>Text from an uploaded CV may be used by that service for model training. Remove identifying details before uploading. We store only the details you see here.</AlertDescription>
        </Alert>
      </Section>

      <Section id="display" title="Display and account" help="Theme and signing out.">
        <div className="flex flex-wrap gap-2">
          <ThemeToggle />
          <Button variant="outline" disabled={busy.logout} onClick={onLogout}>
            {busy.logout ? <Spinner /> : <LogOutIcon aria-hidden />} Log out
          </Button>
        </div>
      </Section>

      <Section id="danger" title="Delete data" help="Both actions are permanent. Your Applied and Dismissed lists stay.">
        <div className="rounded-lg border border-destructive/35 bg-card">
          <div className={dangerRow}>
            <div>
              <strong className="text-sm font-semibold">Delete CV record</strong>
              <p className="mt-0.5 max-w-[480px] text-[13px] text-muted-foreground">Removes the record of your upload. Your profile stays.</p>
            </div>
            <Confirm
              title="Delete your CV?"
              action="Delete CV"
              onConfirm={onDeleteCv}
              trigger={
                <Button variant="outline" size="sm" className={outlineDanger} disabled={!uploaded || busy.cv}>
                  {busy.cv ? <Spinner /> : <Trash2Icon aria-hidden />} Delete CV
                </Button>
              }
            >
              We&apos;ll remove the record of your CV upload. The file was never stored. Your profile details stay.
            </Confirm>
          </div>
          <div className={dangerRow}>
            <div>
              <strong className="text-sm font-semibold">Delete extracted details</strong>
              <p className="mt-0.5 max-w-[480px] text-[13px] text-muted-foreground">Removes your summary, skills, roles, education and projects. Matching stops until you add them again.</p>
            </div>
            <Confirm
              title="Delete extracted details?"
              action="Delete details"
              onConfirm={onDeleteDetails}
              trigger={
                <Button variant="outline" size="sm" className={outlineDanger} disabled={busy.details}>
                  {busy.details ? <Spinner /> : <Trash2Icon aria-hidden />} Delete extracted details
                </Button>
              }
            >
              We&apos;ll delete your summary, skills, years of experience, job titles, work history, education and projects. Job matching stops until you upload a CV or fill them in again. This can&apos;t be undone.
            </Confirm>
          </div>
        </div>
      </Section>
    </>
  )
}
