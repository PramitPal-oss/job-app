"use client"

import { CircleCheckIcon, GlobeIcon, LaptopIcon, MapPinIcon, Undo2Icon, XIcon } from "lucide-react"

import { CompanyTile } from "@/components/shared/company-tile"
import { ScoreBadge } from "@/components/shared/score-ring"
import { SkillChips } from "@/components/shared/skill-chips"
import { SourcePicker } from "@/components/shared/source-picker"
import { Button } from "@/components/ui/button"
import type { Job, JobLink } from "@/lib/api/types"
import { jobDate, workModeLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

type Props = {
  job: Job
  selected?: boolean
  offline?: boolean
  onSelect: () => void
  onOpenLink: (link: JobLink) => void
  /** The Jobs list passes apply and dismiss; Applied and Dismissed pass undo and a dated note. */
  onApply?: () => void
  onDismiss?: () => void
  onUndo?: () => void
  note?: React.ReactNode
}

/** One compact row. The title button covers the whole row; the actions sit above it. */
export function JobRow({ job, selected, offline, onSelect, onOpenLink, onApply, onDismiss, onUndo, note }: Props) {
  const meta = [
    [MapPinIcon, job.location],
    [LaptopIcon, job.workMode && workModeLabel[job.workMode]],
    [GlobeIcon, job.sources[0]?.platform],
  ] as const

  return (
    <article
      aria-labelledby={`job-${job.id}`}
      className={cn(
        "group relative grid cursor-pointer grid-cols-[36px_minmax(0,1fr)_auto] gap-x-3.5 gap-y-1 border-t px-4 py-3.5 transition-colors hover:bg-accent",
        selected && "bg-brand-soft/70 ring-1 ring-brand ring-inset hover:bg-brand-soft/70"
      )}
    >
      <CompanyTile name={job.company} className="size-9 rounded-[9px] text-xs" />
      <div className="grid min-w-0 content-start gap-[3px]">
        <h3 id={`job-${job.id}`} className="min-w-0 text-sm leading-5 font-semibold">
          <button type="button" aria-current={selected || undefined} className="block w-full truncate text-left after:absolute after:inset-0" onClick={onSelect}>
            {job.title}
          </button>
        </h3>
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
          <b className="font-medium text-foreground">{job.company}</b>
          <span>{jobDate(job)}</span>
          {meta.map(
            ([Icon, text], i) =>
              text && (
                <span key={i} className="inline-flex items-center gap-1">
                  <Icon className="size-3" aria-hidden />
                  {text}
                </span>
              )
          )}
          {job.sources.length > 1 && <span className="rounded-full border px-1.5">{job.sources.length} links</span>}
          {note}
          {job.possibleDuplicateOf && <span className="rounded-full bg-warning-soft px-1.5 text-warning-ink">Possible duplicate</span>}
        </p>
        {job.score && <p className="truncate text-[13px] leading-[19px] text-muted-foreground">{job.score.reason}</p>}
        <SkillChips compact matched={job.matchedSkills.slice(0, 3)} missing={job.missingSkills.slice(0, 2)} />
      </div>
      <div className="grid content-between justify-items-end gap-2">
        {job.score ? <ScoreBadge value={job.score.value} kind={job.score.kind} size="sm" /> : <span />}
        {/* Shown on hover and keyboard focus; always shown where there is no hover (touch). */}
        <div className="relative z-[1] flex gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100 [@media(hover:none)]:opacity-100 data-[selected=true]:opacity-100" data-selected={selected}>
          <SourcePicker title={job.title} links={job.sources} onOpen={onOpenLink} offline={offline} />
          {onApply && (
            <Button variant="ghost" size="icon-sm" title="Mark as applied" aria-label={`Mark ${job.title} as applied`} onClick={onApply}>
              <CircleCheckIcon aria-hidden />
            </Button>
          )}
          {onDismiss && (
            <Button variant="ghost" size="icon-sm" title="Dismiss" aria-label={`Dismiss ${job.title}`} onClick={onDismiss}>
              <XIcon aria-hidden />
            </Button>
          )}
          {onUndo && (
            <Button variant="ghost" size="icon-sm" title="Undo: move back to Jobs" aria-label={`Undo ${job.title}`} onClick={onUndo}>
              <Undo2Icon aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
