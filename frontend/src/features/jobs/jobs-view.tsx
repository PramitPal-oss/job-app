"use client"

import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query"
import { FilterIcon, InboxIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useJobActions } from "@/features/tracking/use-job-actions"
import { errorMessage } from "@/features/auth/messages"
import { getJob, listJobs } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { Job, JobLink } from "@/lib/api/types"
import { useMediaQuery, useOnline } from "@/lib/hooks"
import { JobBanners } from "./job-banners"
import { JobCard } from "./job-card"
import { JobDetail } from "./job-detail"
import { JobsToolbar } from "./jobs-toolbar"
import { rememberOpened } from "./opened-jobs"
import { activeFilterCount, emptyFilters, useJobFilters } from "./use-job-filters"
import { useRefresh } from "./use-refresh"

function Skeletons() {
  return (
    <div aria-busy="true" aria-label="Loading jobs" className="grid gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-start justify-between rounded-xl border bg-card p-5">
          <div className="grid w-2/3 gap-3">
            <Skeleton className="h-[18px] w-1/2" />
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3.5 w-full" />
          </div>
          <Skeleton className="size-[54px] rounded-full" />
        </div>
      ))}
    </div>
  )
}

export function JobsView() {
  const client = useQueryClient()
  const { filters, selectedId, setFilters, openJob, closeJob } = useJobFilters()
  const { mark } = useJobActions()
  const online = useOnline()
  const wide = useMediaQuery("(min-width: 1100px)")
  const phone = useMediaQuery("(max-width: 767px)")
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
    body = (
      <>
        <p role="status" className="text-xs text-muted-foreground">
          Showing {items.length} of {meta?.total ?? items.length} {meta?.total === 1 ? "job" : "jobs"} · {filters.sort === "newest" ? "newest first" : "best match first"}
        </p>
        <ul className="grid gap-3">
          {items.map((job) => (
            <li key={job.id}>
              <JobCard job={job} selected={job.id === selectedId} offline={!online} onSelect={() => openJob(job.id)} {...actions(job)} />
            </li>
          ))}
        </ul>
        {list.hasNextPage && (
          <Button variant="outline" className="justify-self-center" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
            {list.isFetchingNextPage && <Spinner />}
            Load more
          </Button>
        )}
      </>
    )
  }

  const detail = selected && <JobDetail job={selected} full={phone} offline={!online} onClose={closeJob} {...actions(selected)} />

  return (
    <div className="flex">
      <div className="min-w-0 flex-1">
        <PageHeader title="Jobs" />
        <div className="grid max-w-[880px] content-start gap-4 px-4 pb-4 md:px-8 md:pb-6">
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

      {wide && detail && (
        <aside
          aria-label="Job details"
          className="sticky top-0 h-svh w-[480px] shrink-0 border-l shadow-lg"
          onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && closeJob()}
        >
          {detail}
        </aside>
      )}
      {!wide && (
        <Sheet open={Boolean(detail)} onOpenChange={(open) => !open && closeJob()}>
          <SheetContent side="right" showCloseButton={false} className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[480px] max-md:data-[side=right]:sm:max-w-none">
            <SheetTitle className="sr-only">{selected?.title ?? "Job details"}</SheetTitle>
            <SheetDescription className="sr-only">Job details</SheetDescription>
            {detail}
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
