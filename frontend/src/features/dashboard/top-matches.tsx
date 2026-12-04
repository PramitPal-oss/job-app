"use client"

import { ArrowRightIcon, CircleCheckIcon, XIcon } from "lucide-react"
import Link from "next/link"

import { CompanyTile } from "@/components/shared/company-tile"
import { LinkSpinner } from "@/components/shared/link-spinner"
import { ScoreBadge } from "@/components/shared/score-ring"
import { SourcePicker } from "@/components/shared/source-picker"
import { Button } from "@/components/ui/button"
import { rememberOpened } from "@/features/jobs/opened-jobs"
import { useJobActions } from "@/features/tracking/use-job-actions"
import type { Dashboard } from "@/lib/api/types"
import { jobDate } from "@/lib/format"
import { useOnline } from "@/lib/hooks"
import { cn } from "@/lib/utils"

export function TopMatches({ strong, className }: { strong: Dashboard["strong"]; className?: string }) {
  const { mark } = useJobActions()
  const online = useOnline()
  const { top, count, minScore } = strong

  return (
    <section id="top-matches" tabIndex={-1} aria-label="Top matches to act on" className={cn("flex min-w-0 scroll-mt-4 flex-col rounded-xl border bg-card shadow-sm", className)}>
      <div className="flex items-start gap-3 px-[18px] pt-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-sm leading-5 font-semibold">Top matches to act on</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Score {minScore}+ that you haven&apos;t applied to or dismissed yet. Best first.</p>
        </div>
        <span className="ml-auto shrink-0 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
          {count > top.length ? `Showing ${top.length} of ${count}` : `${count} ${count === 1 ? "match" : "matches"}`}
        </span>
      </div>
      <div className="flex-1">
        {top.length ? (
          <ol>
            {top.map((job, i) => (
              <li key={job.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t px-[18px] py-2.5 hover:bg-accent sm:grid-cols-[18px_auto_minmax(0,1fr)_auto_auto]">
                <span aria-hidden className="text-right font-mono text-xs text-muted-foreground max-sm:hidden">{i + 1}</span>
                <CompanyTile name={job.company} className="size-8 rounded-lg text-[11px]" />
                <div className="min-w-0">
                  <Link href={`/jobs?job=${job.id}`} className="block truncate text-sm font-semibold hover:underline">
                    {job.title}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {[job.company, job.location, job.sources[0]?.platform, jobDate(job)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {job.score ? <ScoreBadge value={job.score.value} kind={job.score.kind} size="sm" /> : <span />}
                <div className="flex gap-0.5 max-sm:col-span-3 max-sm:justify-end">
                  <SourcePicker
                    title={job.title}
                    links={job.sources}
                    offline={!online}
                    onOpen={(link) => rememberOpened({ id: job.id, title: job.title, company: job.company, location: job.location, source: link.platform })}
                  />
                  <Button variant="ghost" size="icon-sm" title="Mark as applied" aria-label={`Mark ${job.title} as applied`} onClick={() => mark(job, "applied")}>
                    <CircleCheckIcon aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon-sm" title="Dismiss" aria-label={`Dismiss ${job.title}`} onClick={() => mark(job, "dismissed")}>
                    <XIcon aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="grid justify-items-center gap-1.5 border-t px-[18px] py-8 text-center">
            <strong className="text-sm">{count ? "Updating…" : "No strong matches waiting"}</strong>
            <span className="text-[13px] text-muted-foreground">Nothing scored {minScore}+ is left to act on. Refresh Jobs to look for new ones.</span>
          </div>
        )}
      </div>
      <p className="border-t px-[18px] py-2.5 text-xs">
        <Link href="/jobs" className="inline-flex items-center gap-1.5 font-semibold text-brand-ink">
          See all jobs
          <LinkSpinner>
            <ArrowRightIcon className="size-3.5" aria-hidden />
          </LinkSpinner>
        </Link>
      </p>
    </section>
  )
}
