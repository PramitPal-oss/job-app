"use client"

import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query"
import { FilterIcon, InboxIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useJobActions } from "@/features/tracking/use-job-actions"
import { errorMessage } from "@/features/auth/messages"
import { getJob, listJobs } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { Job, JobLink } from "@/lib/api/types"
import { useOnline } from "@/lib/hooks"
import { cn } from "@/lib/utils"
import { JobBanners } from "./job-banners"
import { JobDetail } from "./job-detail"
import { JobPanel } from "./job-panel"
import { JobRow } from "./job-row"
import { JobsToolbar } from "./jobs-toolbar"
import { roundFirstRow, roundLastRow } from "./list-corners"
import { rememberOpened } from "./opened-jobs"
import { activeFilterCount, emptyFilters, useJobFilters } from "./use-job-filters"
import { useRefresh } from "./use-refresh"

function Skeletons() {
  return (
    <div aria-busy="true" aria-label="Loading jobs" className="overflow-hidden rounded-xl border bg-card">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="grid grid-cols-[36px_minmax(0,1fr)_40px] gap-3.5 border-t px-4 py-3.5 first:border-t-0">
          <Skeleton className="size-9 rounded-[9px]" />
          <div className="grid gap-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-full" />
          </div>
          <Skeleton className="size-10 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Bands used when sorting by best match. Unscored jobs fall in the last one. */
export const BANDS = [
  { name: "Strong match", range: "85 and up", min: 85 },
  { name: "Good match", range: "75 to 84", min: 75 },
  { name: "Other matches", range: "below 75", min: -1 },
]

export function groupByScore(jobs: Job[]) {
  return BANDS.map((band, i) => ({
    ...band,
    jobs: jobs.filter((j) => {
      const score = j.score?.value ?? 0
      return score >= band.min && (i === 0 || score < BANDS[i - 1]!.min)
    }),
  })).filter((band) => band.jobs.length)
}

export function JobsView() {
  const client = useQueryClient()
  const { filters, selectedId, setFilters, openJob, selectJob, closeJob } = useJobFilters()
  const { mark } = useJobActions()
  const online = useOnline()
  const refresh = useRefresh()

  const list = useInfiniteQuery({
    queryKey: keys.jobList(filters),
    queryFn: ({ pageParam }) => listJobs(filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    // Poll while a search runs in the background.
    refetchInterval: (query) => (query.state.data?.pages[0]?.meta.refreshing ? 3000 : false),
  })
  const items = list.data?.pages.flatMap((p) => p.items) ?? []
  const meta = list.data?.pages[0]?.meta
  const searching = Boolean(meta?.refreshing)

  // When a search finishes, update the sidebar counts and filter options.
  const wasSearching = React.useRef(false)
  React.useEffect(() => {
    if (wasSearching.current && !searching) void client.invalidateQueries({ queryKey: keys.counts })
    wasSearching.current = searching
  }, [searching, client])

  const inList = items.find((j) => j.id === selectedId)
  const single = useQuery({ queryKey: keys.job(selectedId ?? ""), queryFn: () => getJob(selectedId!), enabled: Boolean(selectedId) && !inList && !list.isPending, retry: false })
  const selected = selectedId ? (inList ?? single.data) : undefined

  const actions = (job: Job) => ({
    onOpenLink: (link: JobLink) => rememberOpened({ id: job.id, title: job.title, company: job.company, location: job.location, source: link.platform }),
    onApply: () => {
      if (job.id === selectedId) closeJob()
      mark(job, "applied")
    },
    onDismiss: () => {
      if (job.id === selectedId) closeJob()
      mark(job, "dismissed")
    },
  })

  const filtered = Boolean(filters.search) || activeFilterCount(filters) > 0
  const searchLimit = Boolean(meta && meta.usage.used >= meta.usage.limit)

  let body: React.ReactNode
  if (list.isPending) {
    body = <Skeletons />
  } else if (list.isError && !list.data) {
    body = (
      <EmptyState
        icon={TriangleAlertIcon}
        tone="destructive"
        title="Couldn't load your jobs"
        actions={
          <Button onClick={() => list.refetch()} disabled={list.isFetching}>
            {list.isFetching ? <Spinner /> : <RotateCwIcon />} Try again
          </Button>
        }
      >
        {errorMessage(list.error)}
      </EmptyState>
    )
  } else if (!items.length && searching) {
    body = <Skeletons />
  } else if (!items.length && filtered) {
    body = (
      <EmptyState icon={FilterIcon} title="No jobs match these filters" actions={<Button variant="outline" onClick={() => setFilters(emptyFilters)}>Clear filters</Button>}>
        Try removing a filter, or search for a different title.
      </EmptyState>
    )
  } else if (!items.length) {
    body = (
      <EmptyState
        icon={InboxIcon}
        title="No jobs yet"
        actions={
          <>
            <Button onClick={refresh.run} disabled={!online || searchLimit || refresh.pending || refresh.wait > 0}>
              {refresh.pending || searching ? <Spinner /> : <RotateCwIcon />} Find jobs
            </Button>
            <Button variant="outline" asChild>
              <Link href="/settings">Check preferences</Link>
            </Button>
          </>
        }
      >
        Nothing to show. Search for jobs that match your profile, or widen your preferences.
      </EmptyState>
    )
  } else {
    const row = (job: Job) => (
      <li key={job.id}>
        <JobRow job={job} selected={job.id === selectedId} offline={!online} onSelect={() => openJob(job.id)} {...actions(job)} />
      </li>
    )
    body = (
      <section aria-label="Job results" className="overflow-clip rounded-xl border bg-card shadow-sm">
        {filters.sort === "newest" ? (
          <ul className={cn(roundFirstRow, !list.hasNextPage && roundLastRow)}>{items.map(row)}</ul>
        ) : (
          groupByScore(items).map((band, i, bands) => (
            <div key={band.name} className="border-t first:border-t-0">
              {/* Stays under the page title while its jobs scroll past. */}
              <h2 className="sticky top-[68px] z-[2] flex items-center gap-2 bg-muted px-4 py-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <b className="text-foreground">{band.name}</b> · {band.range}
                <span className="font-mono font-medium tracking-normal">{band.jobs.length}</span>
              </h2>
              <ul className={cn(i === bands.length - 1 && !list.hasNextPage && roundLastRow)}>{band.jobs.map(row)}</ul>
            </div>
          ))
        )}
        {list.hasNextPage && (
          <div className="flex justify-center border-t p-3.5">
            <Button variant="outline" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
              {list.isFetchingNextPage && <Spinner />}
              Load more
            </Button>
          </div>
        )}
      </section>
    )
  }

  // "4 of 20" and previous / next move through the jobs loaded so far.
  const at = selected ? items.findIndex((j) => j.id === selected.id) : -1
  const step = (to: number) => (items[to] ? () => selectJob(items[to]!.id) : undefined)
  const position = at >= 0 ? { index: at, total: items.length, onPrevious: step(at - 1), onNext: step(at + 1) } : undefined
  const total = meta?.total ?? items.length

  return (
    <div className="flex min-[1100px]:h-svh">
      {/* `relative` keeps screen-reader-only text inside this scroll box. */}
      <div className="thin-scrollbar relative min-w-0 flex-1 min-[1100px]:overflow-y-auto">
        <PageHeader
          title="Jobs"
          subtitle={items.length ? `Showing ${items.length} of ${total} ${total === 1 ? "job" : "jobs"} · ${filters.sort === "newest" ? "newest first" : "best match first"}` : undefined}
        />
        <div className="grid content-start gap-3.5 px-4 pb-6 md:px-7">
          <JobsToolbar
            filters={filters}
            meta={meta}
            onChange={setFilters}
            refresh={{ run: refresh.run, busy: refresh.pending || searching, wait: refresh.wait, disabled: !online || searchLimit }}
          />
          <JobBanners
            offline={!online}
            fetchFailed={Boolean(meta?.lastFetchFailed) && !searching}
            aiLimit={Boolean(meta?.aiLimitReached)}
            searchLimit={searchLimit}
            refreshError={refresh.error}
            onRetry={refresh.run}
          />
          {body}
        </div>
      </div>

      <JobPanel
        open={Boolean(selected)}
        title={selected?.title}
        onClose={closeJob}
        empty={
          items.length ? (
            <div className="grid justify-items-center gap-1.5 px-5 py-10 text-center text-[13px] text-muted-foreground">
              <strong className="text-sm text-foreground">Select a job</strong>
              Its score, skills and description appear here.
            </div>
          ) : undefined
        }
      >
        {(full) => selected && <JobDetail key={selected.id} job={selected} full={full} offline={!online} position={position} onClose={closeJob} {...actions(selected)} />}
      </JobPanel>
    </div>
  )
}
