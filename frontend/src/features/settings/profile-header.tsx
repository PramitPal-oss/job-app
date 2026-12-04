"use client"

import { BriefcaseIcon, CheckCircle2Icon, CodeIcon, FileIcon, PlusIcon, SparklesIcon, UploadIcon } from "lucide-react"
import Link from "next/link"

import { LinkSpinner } from "@/components/shared/link-spinner"
import { Button } from "@/components/ui/button"
import type { Profile } from "@/lib/api/types"
import { longDate } from "@/lib/format"

type Props = {
  email: string
  profile: Profile
  headline: string
  years: string
  skills: number
  roles: number
  projects: number
  strength: { value: number; level: string }
  suggestions: { label: string; gain: string; go: () => void }[]
}

export function ProfileHeader({ email, profile, headline, years, skills, roles, projects, strength, suggestions }: Props) {
  const facts = [
    [BriefcaseIcon, years || "–", "years"],
    [SparklesIcon, skills, "skills"],
    [CheckCircle2Icon, roles, "roles"],
    [CodeIcon, projects, "projects"],
  ] as const

  return (
    <div className="grid gap-5">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div role="img" aria-label={`Profile strength ${strength.value} percent`} className="relative grid size-[68px] place-items-center rounded-full" style={{ background: `conic-gradient(var(--brand) ${strength.value}%, var(--track) 0)` }}>
          <span aria-hidden className="absolute inset-1 grid place-items-center rounded-full border bg-muted text-2xl font-semibold">
            {email.charAt(0).toUpperCase() || "?"}
          </span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-[26px] leading-8 font-semibold tracking-[-0.03em]">{headline || "Add a headline"}</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
            {facts.map(([Icon, value, label]) => (
              <li key={label} className="inline-flex items-center gap-1.5">
                <Icon className="size-3.5" aria-hidden />
                <b className="font-medium text-foreground">{value}</b> {label}
              </li>
            ))}
            <li className="inline-flex items-center gap-1.5">
              <FileIcon className="size-3.5" aria-hidden />
              {profile.cvUploadedAt ? `CV read by AI on ${longDate(profile.cvUploadedAt)}` : "No CV on file"}
            </li>
          </ul>
        </div>
        <Button variant="outline" className="col-span-full justify-self-start md:col-span-1" asChild>
          <Link href="/onboarding/cv?replace=1">
            <LinkSpinner>
              <UploadIcon aria-hidden />
            </LinkSpinner>
            {profile.cvUploadedAt ? "Replace CV" : "Upload a CV"}
          </Link>
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card px-4 py-3.5 shadow-sm">
        <div className="grid min-w-40 gap-0.5">
          <strong className="text-sm font-semibold">Profile strength · {strength.level}</strong>
          <span className="text-xs text-muted-foreground">Better profiles get sharper match scores.</span>
        </div>
        <div role="progressbar" aria-label="Profile strength" aria-valuenow={strength.value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-48 overflow-hidden rounded-full bg-track">
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${strength.value}%` }} />
        </div>
        <span className="font-mono text-[13px]">{strength.value}%</span>
        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 md:ml-auto">
            {suggestions.map((s) => (
              <button key={s.label} type="button" onClick={s.go} className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-dashed border-border-strong px-3 text-[13px] font-medium hover:bg-accent">
                <PlusIcon className="size-3.5 text-brand" aria-hidden />
                {s.label}
                <small className="font-mono text-[11px] text-brand-ink">{s.gain}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
