"use client"

import {
  CheckIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  GlobeIcon,
  LaptopIcon,
  MapPinIcon,
  MinusIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { ScoreRing } from "./score-ring"

export type JobLink = { source: string; url: string }

export type Job = {
  id: string
  title: string
  company: string
  location: string
  workMode: "Remote" | "Hybrid" | "Office"
  source: string
  postedLabel: string // "Posted 2 days ago"
  score: { value: number; kind: "ai" | "basic" }
  reason: string
  matched: string[]
  missing: string[]
  links: JobLink[]
  possibleDuplicate?: boolean
}

function initials(name: string) {
  const words = name.replace(/[()]/g, " ").split(/\s+/).filter((w) => /[a-z]/i.test(w[0] ?? ""))
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? words[0]?.[1] ?? "")).toUpperCase()
}

/** Two-letter company tile. Never fetch real logos. */
export function CompanyTile({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-md border bg-muted font-semibold tracking-tight text-foreground",
        size === "sm" ? "size-8 text-xs" : "size-[42px] text-sm"
      )}
    >
      {initials(name)}
    </span>
  )
}

function hostAndPath(url: string) {
  return url.replace(/^https?:\/\//, "")
}

type JobCardProps = {
  job: Job
  selected?: boolean
  onSelect: (job: Job) => void
  /** Called when a link is opened, so the app can ask "Did you apply?" on return. */
  onOpen: (job: Job, link: JobLink) => void
  onApply: (job: Job) => void
  onDismiss: (job: Job) => void
}

export function JobCard({ job, selected, onSelect, onOpen, onApply, onDismiss }: JobCardProps) {
  const [first, ...rest] = job.links

  const openLink = (link: JobLink) => (
    <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen(job, link)}>
      Open job
      <ExternalLinkIcon />
      <span className="sr-only">(opens {link.source} in a new tab)</span>
    </a>
  )

  return (
    <Card
      data-selected={selected || undefined}
      className="gap-3.5 rounded-xl px-5 py-[18px] shadow-sm transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-md data-[selected]:border-brand data-[selected]:shadow-md data-[selected]:ring-1 data-[selected]:ring-brand"
    >
      <div className="flex items-start gap-3.5">
        <CompanyTile name={job.company} />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h3 className="text-[15px] leading-[22px] font-semibold tracking-tight">
            <button type="button" className="text-left underline-offset-4 hover:underline" onClick={() => onSelect(job)}>
              {job.title}
            </button>
          </h3>
          <p className="text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{job.company}</span> · {job.postedLabel}
          </p>
          {(job.possibleDuplicate || rest.length > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {job.possibleDuplicate && (
                <Badge className="border-transparent bg-warning-soft text-warning-ink">
                  <CopyIcon /> Possible duplicate
                </Badge>
              )}
              {rest.length > 0 && <Badge variant="outline">{job.links.length} links</Badge>}
            </div>
          )}
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground [&_li]:inline-flex [&_li]:h-6 [&_li]:items-center [&_li]:gap-1.5 [&_li]:rounded-sm [&_li]:bg-muted [&_li]:px-2 [&_svg]:size-3.5">
            <li><MapPinIcon aria-hidden />{job.location}</li>
            <li><LaptopIcon aria-hidden />{job.workMode}</li>
            <li><GlobeIcon aria-hidden />{job.source}</li>
          </ul>
        </div>
        <ScoreRing value={job.score.value} kind={job.score.kind} />
      </div>

      <p className="text-[13px] leading-5">{job.reason}</p>

      <div className="grid gap-1.5">
        <SkillRow label="Matched" skills={job.matched.slice(0, 5)} matched />
        <SkillRow label="Missing" skills={job.missing.slice(0, 5)} />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t pt-3.5">
        {rest.length === 0 ? (
          <Button size="sm" asChild>{openLink(first)}</Button>
        ) : (
          <ButtonGroup>
            <Button size="sm" asChild>{openLink(first)}</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-sm" aria-label={`Choose from ${job.links.length} links`}>
                  <ChevronDownIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[340px]">
                <DropdownMenuLabel className="text-xs text-muted-foreground">Listed in {job.links.length} places</DropdownMenuLabel>
                {job.links.map((link) => (
                  <DropdownMenuItem key={link.url} asChild>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen(job, link)}>
                      <GlobeIcon />
                      <span className="grid min-w-0">
                        <span>{link.source}</span>
                        <span className="truncate font-mono text-[11px] text-muted-foreground">{hostAndPath(link.url)}</span>
                      </span>
                      <ExternalLinkIcon className="ml-auto" />
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </ButtonGroup>
        )}
        <Button size="sm" variant="outline" onClick={() => onApply(job)}>
          <CircleCheckIcon /> Mark as applied
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => onDismiss(job)}>
          <XIcon /> Dismiss
        </Button>
      </div>
    </Card>
  )
}

function SkillRow({ label, skills, matched = false }: { label: string; skills: string[]; matched?: boolean }) {
  if (skills.length === 0) return null
  return (
    <ul aria-label={`${label} skills`} className="flex flex-wrap items-center gap-1.5">
      <li className="w-14 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{label}</li>
      {skills.map((skill) => (
        <li key={skill}>
          <Badge
            variant="outline"
            className={cn(
              "h-6 rounded-sm px-2 text-xs",
              matched ? "border-transparent bg-brand-soft text-brand-ink" : "border-dashed border-border-strong text-muted-foreground"
            )}
          >
            {matched ? <CheckIcon className="stroke-[2.5]" /> : <MinusIcon />}
            <span className="sr-only">{label}: </span>
            {skill}
          </Badge>
        </li>
      ))}
    </ul>
  )
}
