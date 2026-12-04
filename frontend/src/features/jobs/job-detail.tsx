"use client"

import { useQuery } from "@tanstack/react-query"
import { ArrowLeftIcon, CircleCheckIcon, CopyIcon, ExternalLinkIcon, Undo2Icon, XIcon } from "lucide-react"

import { CompanyTile } from "@/components/shared/company-tile"
import { SkillChips } from "@/components/shared/skill-chips"
import { SourcePicker } from "@/components/shared/source-picker"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { getJob } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { Job, JobLink } from "@/lib/api/types"
import { jobDate, safeHttpUrl } from "@/lib/format"
import { MetaPills, Score } from "./job-card"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t py-5 first:border-t-0 first:pt-0">
      <h3 className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

function DuplicateNote({ id }: { id: string }) {
  const other = useQuery({ queryKey: keys.job(id), queryFn: () => getJob(id), retry: false })
  return (
    <Alert variant="warning" role="note">
      <CopyIcon />
      <AlertTitle>Possible duplicate</AlertTitle>
      <AlertDescription>
        {other.data
          ? `Looks like the same job as "${other.data.title} – ${other.data.company}" on ${other.data.sources[0]?.platform ?? "another site"}.`
          : "Looks like the same job as another listing."}
      </AlertDescription>
    </Alert>
  )
}

type Props = {
  job: Job
  full?: boolean
  offline?: boolean
  onClose: () => void
  onOpenLink: (link: JobLink) => void
  onApply?: () => void
  onDismiss?: () => void
  onUndo?: () => void
}

export function JobDetail({ job, full, offline, onClose, onOpenLink, onApply, onDismiss, onUndo }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <header className="grid gap-3 border-b px-4 py-4 md:px-6">
        <div className="flex items-center gap-2">
          {full && (
            <Button variant="ghost" size="icon" aria-label="Back to jobs" onClick={onClose}>
              <ArrowLeftIcon />
            </Button>
          )}
          <span className="flex-1 text-xs text-muted-foreground">Job details</span>
          {!full && (
            <Button variant="ghost" size="icon" aria-label="Close job details" onClick={onClose}>
              <XIcon />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <CompanyTile name={job.company} />
          <div>
            <h2 className="text-xl leading-[26px] font-semibold tracking-tight">{job.title}</h2>
            <p className="text-[13px]">
              {job.company} <span className="text-muted-foreground">· {jobDate(job)}</span>
            </p>
          </div>
        </div>
        <MetaPills job={job} />
      </header>

      {/* `relative` keeps screen-reader-only text (position: absolute) inside this scroll box.
          Without it, a long description stretched the whole page. */}
      <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6">
        {job.possibleDuplicateOf && (
          <div className="pb-5">
            <DuplicateNote id={job.possibleDuplicateOf} />
          </div>
        )}
        {job.score && (
          <Section title="Why this score">
            <div className="flex items-center gap-4 rounded-lg border bg-muted px-4 py-3.5">
              <Score job={job} surface="muted" />
              <div className="grid gap-1 text-[13px]">
                <p>{job.score.reason}</p>
                <p className="text-muted-foreground">
                  {job.score.kind === "ai"
                    ? "Scored by AI from your profile and the job description. AI can make mistakes."
                    : "Basic score: rules comparing your profile and preferences with the job."}
                </p>
              </div>
            </div>
            {job.scoreFactors.length > 0 && (
              <ul className="divide-y text-[13px]">
                {job.scoreFactors.map((f) => (
                  <li key={f.label} className="flex justify-between gap-3 py-2">
                    <span>{f.label}</span>
                    <span className="font-mono text-muted-foreground">
                      {f.points}/{f.max}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
        <Section title="Skills">
          <SkillChips matched={job.matchedSkills} missing={job.missingSkills} />
        </Section>
        <Section title="About the role">
          {/* Plain text only: the description comes from outside and is never treated as HTML. */}
          <p className="text-sm leading-[23px] break-words whitespace-pre-line">{job.description || "No description given."}</p>
        </Section>
        <Section title="Where it's listed">
          <ul className="grid gap-2">
            {job.sources
              .filter((s) => safeHttpUrl(s.url))
              .map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onOpenLink(link)}
                    className="flex items-center gap-3 rounded-lg border px-3.5 py-2.5 shadow-xs hover:bg-accent"
                  >
                    <span className="grid min-w-0 flex-1">
                      <span className="font-medium">{link.platform}</span>
                      <span className="truncate font-mono text-[11px] text-muted-foreground">{link.url.replace(/^https?:\/\//, "")}</span>
                    </span>
                    <ExternalLinkIcon className="size-4 text-muted-foreground" aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
          </ul>
        </Section>
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t px-4 py-3 md:px-6">
        <SourcePicker links={job.sources} onOpen={onOpenLink} offline={offline} size="default" />
        {onApply && (
          <Button variant="outline" onClick={onApply}>
            <CircleCheckIcon aria-hidden /> Mark as applied
          </Button>
        )}
        {onUndo && (
          <Button variant="outline" onClick={onUndo}>
            <Undo2Icon aria-hidden /> Undo
          </Button>
        )}
        {onDismiss && (
          <Button variant="ghost" className="ml-auto text-muted-foreground" onClick={onDismiss}>
            <XIcon aria-hidden /> Dismiss
          </Button>
        )}
      </footer>
    </div>
  )
}
