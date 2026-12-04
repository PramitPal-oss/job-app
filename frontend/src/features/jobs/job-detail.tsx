"use client"

import { useQuery } from "@tanstack/react-query"
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, CircleCheckIcon, CopyIcon, ExternalLinkIcon, GlobeIcon, LaptopIcon, MapPinIcon, Undo2Icon, XIcon } from "lucide-react"

import { CompanyTile } from "@/components/shared/company-tile"
import { ScoreBadge } from "@/components/shared/score-ring"
import { SkillChips } from "@/components/shared/skill-chips"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { getJob } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { Job, JobLink } from "@/lib/api/types"
import { jobDate, safeHttpUrl, workModeLabel } from "@/lib/format"
import { AboutRole } from "./about-role"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t py-[18px] first:border-t-0">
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

export type PanelPosition = { index: number; total: number; onPrevious?: () => void; onNext?: () => void }

type Props = {
  job: Job
  full?: boolean
  offline?: boolean
  position?: PanelPosition
  onClose: () => void
  onOpenLink: (link: JobLink) => void
  onApply?: () => void
  onDismiss?: () => void
  onUndo?: () => void
}

export function JobDetail({ job, full, offline, position, onClose, onOpenLink, onApply, onDismiss, onUndo }: Props) {
  const links = job.sources.filter((s) => safeHttpUrl(s.url))
  const first = links[0]
  const pills = [
    [MapPinIcon, job.location],
    [LaptopIcon, job.workMode && workModeLabel[job.workMode]],
    [GlobeIcon, first?.platform],
  ] as const

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="grid gap-3.5 border-b bg-linear-to-b from-muted/80 to-transparent px-5 pt-3.5 pb-4">
        <div className="flex items-center gap-1">
          {full && (
            <Button variant="ghost" size="icon" aria-label="Back to jobs" onClick={onClose}>
              <ArrowLeftIcon />
            </Button>
          )}
          <span className="mr-auto font-mono text-[11px] text-muted-foreground">{position ? `${position.index + 1} of ${position.total}` : "Job details"}</span>
          {position && (
            <span className="mr-1 inline-flex overflow-hidden rounded-md border bg-card">
              <Button variant="ghost" size="icon-sm" className="rounded-none" aria-label="Previous job" disabled={!position.onPrevious} onClick={position.onPrevious}>
                <ChevronLeftIcon aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" className="rounded-none border-l-border" aria-label="Next job" disabled={!position.onNext} onClick={position.onNext}>
                <ChevronRightIcon aria-hidden />
              </Button>
            </span>
          )}
          {!full && (
            <Button variant="ghost" size="icon-sm" aria-label="Close job details" onClick={onClose}>
              <XIcon />
            </Button>
          )}
        </div>
        <div className="grid grid-cols-[46px_minmax(0,1fr)] items-center gap-3.5">
          <CompanyTile name={job.company} className="size-[46px] rounded-xl text-[15px]" />
          <div className="min-w-0">
            <h2 className="text-lg leading-6 font-semibold tracking-tight text-balance break-words">{job.title}</h2>
            <p className="text-[13px] text-muted-foreground">
              <b className="font-medium text-foreground">{job.company}</b> · {jobDate(job)}
            </p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
          {pills.map(
            ([Icon, text], i) =>
              text && (
                <li key={i} className="inline-flex h-6 items-center gap-1.5 rounded-sm border bg-card px-2">
                  <Icon className="size-3.5" aria-hidden />
                  {text}
                </li>
              )
          )}
        </ul>
      </header>

      {/* `relative` keeps screen-reader-only text inside this scroll box. */}
      <div className="thin-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-0.5 pb-2">
        {job.possibleDuplicateOf && (
          <div className="py-4">
            <DuplicateNote id={job.possibleDuplicateOf} />
          </div>
        )}
        {job.score && (
          <Section title="Why this score">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-lg border bg-muted p-4">
              <ScoreBadge value={job.score.value} kind={job.score.kind} surface="muted" />
              <div>
                <p className="text-[13px] leading-[21px]">{job.score.reason}</p>
                <p className="mt-2 border-t border-dashed pt-2 text-xs text-muted-foreground">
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
          {job.matchedSkills.length || job.missingSkills.length ? (
            <SkillChips matched={job.matchedSkills} missing={job.missingSkills} />
          ) : (
            <p className="text-[13px] text-muted-foreground">No known skills listed in this job.</p>
          )}
        </Section>
        <Section title="About the role">
          <AboutRole description={job.description} />
        </Section>
        {links.length > 0 && (
          <Section title="Where it's listed">
            <ul className="grid gap-2">
              {links.map((link) => (
                <li key={link.url}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpenLink(link)} className="flex items-center gap-3 rounded-lg border px-3.5 py-2.5 shadow-xs hover:bg-accent">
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
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t bg-card px-4 py-3">
        {first && !offline ? (
          <Button className="min-w-0 flex-1" asChild>
            <a href={first.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpenLink(first)}>
              <span className="truncate">Open job on {first.platform}</span>
              <ExternalLinkIcon aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        ) : (
          <Button className="flex-1" disabled>
            Open job <ExternalLinkIcon aria-hidden />
          </Button>
        )}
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
          <Button variant="ghost" size="icon" title="Dismiss" aria-label="Dismiss this job" onClick={onDismiss}>
            <XIcon aria-hidden />
          </Button>
        )}
      </footer>
    </div>
  )
}
