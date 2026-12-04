"use client"

import { useQuery } from "@tanstack/react-query"
import { InfoIcon, RotateCwIcon, TrendingDownIcon, TrendingUpIcon, TriangleAlertIcon } from "lucide-react"
import * as React from "react"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { errorMessage } from "@/features/auth/messages"
import { CvReviewEntry } from "@/features/cv-review/entry"
import { getDashboard } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { Dashboard } from "@/lib/api/types"
import { longDate, shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Bars, Columns, Panel, Spread } from "./charts"
import { TopMatches } from "./top-matches"

const signed = (n: number) => (n > 0 ? `+${n}` : n === 0 ? "±0" : `−${-n}`)

function Delta({ now, before }: { now: number; before: number }) {
  const diff = now - before
  const Icon = diff < 0 ? TrendingDownIcon : TrendingUpIcon
  return (
    <>
      {diff !== 0 && <Icon className="size-[13px]" aria-hidden />}
      {signed(diff)} vs last week
    </>
  )
}

const tile = "grid content-start gap-1.5 rounded-xl border bg-card px-4 pt-4 pb-3.5 text-left shadow-sm"

function Tile({ label, value, unit, children, onClick, className }: { label: string; value: React.ReactNode; unit?: string; children?: React.ReactNode; onClick?: () => void; className?: string }) {
  const inner = (
    <>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="flex flex-wrap items-baseline gap-x-1.5 font-mono text-3xl leading-9 font-medium tracking-tight">
        {value}
        {unit && <small className="font-sans text-[13px] tracking-normal text-muted-foreground">{unit}</small>}
      </span>
      <span className="grid gap-1.5 text-xs text-muted-foreground">{children}</span>
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(tile, "transition hover:-translate-y-px hover:shadow-md", className)}>
      {inner}
    </button>
  ) : (
    <div className={cn(tile, className)}>{inner}</div>
  )
}

function Content({ data, range }: { data: Dashboard; range: number }) {
  const weeks = data.weeks.slice(-range)
  const labels = weeks.map((w) => shortDate(w.start))
  const now = data.weeks.at(-1)!
  const before = data.weeks.at(-2)!
  const { searches, strong } = data
  const spread = [
    { name: "Below 50", hint: "Weak fit", count: data.spread.below50 },
    { name: "50 – 74", hint: "Worth a look", count: data.spread.from50 },
    { name: "75 and up", hint: "Strong match", count: data.spread.from75 },
  ]
  const goToMatches = () => {
    const el = document.getElementById("top-matches")
    el?.scrollIntoView({ behavior: "smooth", block: "start" })
    el?.focus({ preventScroll: true })
  }
  const trend = (field: "found" | "applied") => ({ head: ["Week of", "Count"] as [string, string], rows: weeks.map((w, i) => [labels[i]!, w[field]] as [string, number]) })
  const counted = (head: string, rows: { label: string; count: number }[]) => ({ head: [head, "Jobs"] as [string, string], rows: rows.map((r) => [r.label, r.count] as [string, number]) })

  return (
    <>
      {data.firstWeek && (
        <Alert role="note">
          <InfoIcon />
          <AlertTitle>Your first week</AlertTitle>
          <AlertDescription>Trend charts fill in as weeks pass. Until then, start with your top matches.</AlertDescription>
        </Alert>
      )}

      <section aria-label="This week at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
        <Tile label="New jobs this week" value={now.found}>
          <span className="flex items-center gap-1">{data.firstWeek ? "Your first week of searches" : <Delta now={now.found} before={before.found} />}</span>
        </Tile>
        <Tile label="Strong matches to act on" value={strong.count} unit={`score ${strong.minScore}+`} onClick={goToMatches} className="border-brand ring-1 ring-brand">
          <span className="font-semibold text-brand-ink">{strong.count ? "Review now" : "All caught up"}</span>
        </Tile>
        <Tile label="Applied" value={now.applied} unit={`this week · ${data.appliedTotal} total`}>
          <span className="flex items-center gap-1">{data.firstWeek ? "Since you started" : <Delta now={now.applied} before={before.applied} />}</span>
        </Tile>
        <Tile label="Average match score" value={data.average ?? "–"} unit={data.average === null ? undefined : "/ 100"}>
          <span>
            {data.aiScored} of {data.totalJobs} jobs AI-scored
            {data.average !== null && data.averagePreviously !== null && ` · ${signed(data.average - data.averagePreviously)}`}
          </span>
        </Tile>
        <Tile label="Searches this month" value={searches.used} unit={`/ ${searches.limit}`} className="max-lg:col-span-1">
          <span role="progressbar" aria-label="Searches used this month" aria-valuenow={searches.used} aria-valuemin={0} aria-valuemax={searches.limit} className="block h-1 overflow-hidden rounded-full bg-track">
            <span className="block h-full rounded-full bg-muted-foreground" style={{ width: `${Math.min(100, (searches.used / searches.limit) * 100)}%` }} />
          </span>
          <span>
            {Math.max(0, searches.limit - searches.used)} left · resets {longDate(searches.resetsOn)}
          </span>
        </Tile>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <TopMatches strong={strong} className="xl:col-span-7" />
        <Panel title="Applications per week" hint="Are you keeping pace?" table={trend("applied")} className="xl:col-span-5">
          <Columns labels={labels} values={weeks.map((w) => w.applied)} unit={["application", "applications"]} empty="Your weekly trend appears once you have two weeks of applications." />
        </Panel>
        <Panel title="New jobs found per week" hint="Is the market, or your search, drying up?" table={trend("found")} footer={'"New" means first seen by Job Tracker, not the posting date.'} className="xl:col-span-4">
          <Columns labels={labels} values={weeks.map((w) => w.found)} unit={["new job", "new jobs"]} empty="Your weekly trend appears after two weeks of searches." />
        </Panel>
        <Panel title="Match score spread" hint="How many jobs are worth your time." table={{ head: ["Score", "Jobs"], rows: spread.map((b) => [b.name, b.count]) }} footer={`${data.totalJobs} jobs in total · AI and Basic scores combined.`} className="xl:col-span-4">
          <Spread bands={spread} total={data.totalJobs} />
        </Panel>
        <Panel title="Skills jobs ask for that you don't list" hint="What to learn next." table={counted("Skill", data.missingSkills)} footer={`From ${data.aiScored} AI-scored jobs. Basic-scored jobs are not included.`} className="xl:col-span-4">
          <Bars rows={data.missingSkills} unit="AI-scored jobs ask for it" empty="No skill is missing from two or more AI-scored jobs yet." />
        </Panel>
        <Panel title="Jobs by city" hint="Which locations to keep searching." table={counted("City", data.cities)} className="xl:col-span-6">
          <Bars rows={data.cities} unit="jobs" empty="No jobs yet." />
        </Panel>
        <Panel title="Jobs by source" hint="Where your openings come from." table={counted("Source", data.sources)} className="xl:col-span-6">
          <Bars rows={data.sources} unit="jobs" empty="No jobs yet." />
        </Panel>
      </div>
    </>
  )
}

export function DashboardView() {
  const [range, setRange] = React.useState(8)
  const query = useQuery({ queryKey: keys.dashboard, queryFn: getDashboard })
  const week = query.data?.weeks.at(-1)?.start

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <PageHeader title="Dashboard" />
      <div className="grid gap-5 px-4 pb-8 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-muted-foreground">{week && `Week of ${longDate(week)} · `}what to do today and how your search is going.</p>
          <div role="group" aria-label="Chart range" className="inline-flex rounded-md border bg-muted p-0.5">
            {[4, 8].map((n) => (
              <button key={n} type="button" aria-pressed={range === n} onClick={() => setRange(n)} className="h-7 rounded-[5px] px-3 text-xs font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs">
                Last {n} weeks
              </button>
            ))}
          </div>
        </div>
        <CvReviewEntry className="md:hidden" />
        {query.data ? (
          <Content data={query.data} range={range} />
        ) : query.isError ? (
          <EmptyState icon={TriangleAlertIcon} tone="destructive" title="Couldn't load the dashboard" actions={<Button onClick={() => query.refetch()}><RotateCwIcon /> Try again</Button>}>
            {errorMessage(query.error)}
          </EmptyState>
        ) : (
          <div aria-busy="true" aria-label="Loading dashboard" className="grid gap-4">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        )}
      </div>
    </div>
  )
}
