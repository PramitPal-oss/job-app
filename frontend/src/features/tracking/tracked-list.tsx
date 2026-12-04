"use client"

import { useQuery } from "@tanstack/react-query"
import { ArchiveXIcon, CircleCheckIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { errorMessage } from "@/features/auth/messages"
import { JobDetail } from "@/features/jobs/job-detail"
import { JobPanel } from "@/features/jobs/job-panel"
import { JobRow } from "@/features/jobs/job-row"
import { roundFirstRow, roundLastRow } from "@/features/jobs/list-corners"
import { listTracked } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { TrackedJob, TrackedStatus } from "@/lib/api/types"
import { longDate } from "@/lib/format"
import { useOnline } from "@/lib/hooks"
import { cn } from "@/lib/utils"
import { useJobActions } from "./use-job-actions"

const copy = {
  applied: {
    title: "Applied",
    intro: "Jobs you marked as applied. Undo moves a job back to Jobs.",
    icon: CircleCheckIcon,
    verb: "Marked applied",
    emptyTitle: "Nothing here yet",
    empty: "When you apply to a job, mark it as applied and it shows up here.",
  },
  dismissed: {
    title: "Dismissed",
    intro: "Jobs you're not interested in. They won't come back in searches unless you undo.",
    icon: ArchiveXIcon,
    verb: "Dismissed",
    emptyTitle: "Nothing dismissed",
    empty: "Jobs you dismiss, or mark as not interested, show up here.",
  },
}

/** Applied and Dismissed: the same layout as Jobs, with Undo in place of apply and dismiss. */
export function TrackedList({ status }: { status: TrackedStatus }) {
  const text = copy[status]
  const list = useQuery({ queryKey: keys.tracked(status), queryFn: () => listTracked(status) })
  const { restore } = useJobActions()
  const online = useOnline()
  const router = useRouter()
  const pathname = usePathname()
  const selectedId = useSearchParams().get("job")

  const items = list.data ?? []
  const at = items.findIndex((j) => j.id === selectedId)
  const selected = at >= 0 ? items[at] : undefined

  // Opening pushes, so Back closes the details; moving between neighbours replaces.
  const openJob = (id: string) => router.push(`${pathname}?job=${id}`, { scroll: false })
  const selectJob = (id: string) => router.replace(`${pathname}?job=${id}`, { scroll: false })
  const closeJob = () => router.replace(pathname, { scroll: false })
  const step = (to: number) => (items[to] ? () => selectJob(items[to]!.id) : undefined)

  const undo = (job: TrackedJob) => {
    if (job.id === selectedId) closeJob()
    restore(job, status)
  }

  const Icon = text.icon
  const count = `${items.length} ${items.length === 1 ? "job" : "jobs"}`

  return (
    <div className="flex min-[1100px]:h-svh">
      <div className="thin-scrollbar relative min-w-0 flex-1 min-[1100px]:overflow-y-auto">
        <PageHeader title={text.title} subtitle={items.length ? `${count} · newest first` : undefined} />
        <div className="grid content-start gap-3.5 px-4 pb-6 md:px-7">
          <p className="text-[13px] text-muted-foreground">{text.intro}</p>
          {list.isPending ? (
            <Skeleton className="h-48 rounded-xl" aria-label="Loading" />
          ) : list.isError && !list.data ? (
            <EmptyState icon={TriangleAlertIcon} tone="destructive" title="Couldn't load this list" actions={<Button onClick={() => list.refetch()}><RotateCwIcon /> Try again</Button>}>
              {errorMessage(list.error)}
            </EmptyState>
          ) : !items.length ? (
            <EmptyState icon={text.icon} title={text.emptyTitle} actions={<Button variant="outline" asChild><Link href="/jobs">Go to Jobs</Link></Button>}>
              {text.empty}
            </EmptyState>
          ) : (
            <section aria-label={`${text.title} jobs`} className="overflow-clip rounded-xl border bg-card shadow-sm">
              <ul className={cn(roundFirstRow, roundLastRow)}>
                {items.map((job) => (
                  <li key={job.id}>
                    <JobRow
                      job={job}
                      selected={job.id === selectedId}
                      offline={!online}
                      onSelect={() => openJob(job.id)}
                      // Opening a link from here never asks "Did you apply?".
                      onOpenLink={() => {}}
                      onUndo={() => undo(job)}
                      note={
                        <span className="inline-flex items-center gap-1">
                          <Icon className={cn("size-3", status === "applied" && "text-brand")} aria-hidden />
                          {text.verb} {longDate(job.markedAt)}
                        </span>
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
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
        {(full) =>
          selected && (
            <JobDetail
              key={selected.id}
              job={selected}
              full={full}
              offline={!online}
              position={{ index: at, total: items.length, onPrevious: step(at - 1), onNext: step(at + 1) }}
              onClose={closeJob}
              onOpenLink={() => {}}
              onUndo={() => undo(selected)}
            />
          )
        }
      </JobPanel>
    </div>
  )
}
