"use client"

import { CircleCheckIcon, CopyIcon, GlobeIcon, LaptopIcon, MapPinIcon, XIcon } from "lucide-react"

import { CompanyTile } from "@/components/shared/company-tile"
import { ScoreBadge } from "@/components/shared/score-ring"
import { SkillChips } from "@/components/shared/skill-chips"
import { SourcePicker } from "@/components/shared/source-picker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Job, JobLink } from "@/lib/api/types"
import { jobDate, workModeLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

export function MetaPills({ job }: { job: Job }) {
  const items = [
    [MapPinIcon, job.location],
    [LaptopIcon, job.workMode && workModeLabel[job.workMode]],
    [GlobeIcon, job.sources[0]?.platform],
  ] as const
  return (
    <ul className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
      {items.map(
        ([Icon, text], i) =>
          text && (
            <li key={i} className="inline-flex h-6 items-center gap-1.5 rounded-sm bg-muted px-2">
              <Icon className="size-3.5" aria-hidden />
              {text}
            </li>
          )
      )}
    </ul>
  )
}

export function Score({ job, surface }: { job: Job; surface?: "card" | "muted" }) {
  if (!job.score) return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="rounded-md">
          <ScoreBadge value={job.score.value} kind={job.score.kind} surface={surface} />
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {job.score.kind === "ai" ? "Scored by AI. It can make mistakes." : "Keyword and rule overlap with your profile."}
      </TooltipContent>
    </Tooltip>
  )
}

type Props = {
  job: Job
  selected?: boolean
  offline?: boolean
  onSelect: () => void
  onOpenLink: (link: JobLink) => void
  onApply: () => void
  onDismiss: () => void
}

export function JobCard({ job, selected, offline, onSelect, onOpenLink, onApply, onDismiss }: Props) {
  return (
    <article
      aria-labelledby={`job-${job.id}`}
      className={cn(
        "grid cursor-pointer gap-3.5 rounded-xl border bg-card px-5 py-[18px] shadow-sm transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-md",
        selected && "border-brand shadow-md ring-1 ring-brand"
      )}
      // Empty card space opens the details; the title button does it for keyboards.
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a, button, [tabindex]") && e.currentTarget.contains(e.target as Node)) onSelect()
      }}
    >
      <div className="flex items-start gap-3.5">
        <CompanyTile name={job.company} />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h2 id={`job-${job.id}`} className="text-[15px] leading-[22px] font-semibold tracking-tight">
            <button type="button" className="text-left underline-offset-4 hover:underline" onClick={onSelect}>
              {job.title}
            </button>
          </h2>
          <p className="text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{job.company}</span> · {jobDate(job)}
          </p>
          {(job.possibleDuplicateOf || job.sources.length > 1) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {job.possibleDuplicateOf && (
                <Badge variant="warning">
                  <CopyIcon aria-hidden /> Possible duplicate
                </Badge>
              )}
              {job.sources.length > 1 && <Badge variant="outline">{job.sources.length} links</Badge>}
            </div>
          )}
          <div className="mt-2">
            <MetaPills job={job} />
          </div>
        </div>
        <Score job={job} />
      </div>
      {job.score && <p className="text-[13px] leading-5">{job.score.reason}</p>}
      <SkillChips matched={job.matchedSkills} missing={job.missingSkills} limit={5} />
      <div className="flex flex-wrap items-center gap-2 border-t pt-3.5">
        <SourcePicker links={job.sources} onOpen={onOpenLink} offline={offline} />
        <Button size="sm" variant="outline" onClick={onApply}>
          <CircleCheckIcon aria-hidden /> Mark as applied
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={onDismiss}>
          <XIcon aria-hidden /> Dismiss
        </Button>
      </div>
    </article>
  )
}
