"use client"

import { useQuery } from "@tanstack/react-query"
import { ArchiveXIcon, CircleCheckIcon, ExternalLinkIcon, RotateCwIcon, TriangleAlertIcon, Undo2Icon } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { PageHeader } from "@/components/layout/page-header"
import { CompanyTile } from "@/components/shared/company-tile"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { errorMessage } from "@/features/auth/messages"
import { listTracked } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { TrackedStatus } from "@/lib/api/types"
import { longDate, safeHttpUrl, workModeLabel } from "@/lib/format"
import { useJobActions } from "./use-job-actions"

const copy = {
  applied: {
    title: "Applied",
    intro: "Jobs you marked as applied, newest first. Undo moves a job back to Jobs.",
    icon: CircleCheckIcon,
    emptyTitle: "Nothing here yet",
    empty: "When you apply to a job, mark it as applied and it shows up here.",
  },
  dismissed: {
    title: "Dismissed",
    intro: "Jobs you're not interested in. They won't come back in searches unless you undo.",
    icon: ArchiveXIcon,
    emptyTitle: "Nothing dismissed",
    empty: "Jobs you dismiss, or mark as not interested, show up here.",
  },
}

export function TrackedList({ status }: { status: TrackedStatus }) {
  const text = copy[status]
  const list = useQuery({ queryKey: keys.tracked(status), queryFn: () => listTracked(status) })
  const { restore } = useJobActions()

  return (
    <>
      <PageHeader title={text.title} count={list.data && `${list.data.length} ${list.data.length === 1 ? "job" : "jobs"}`} />
      <div className="grid max-w-[880px] gap-4 px-4 pb-4 md:px-8 md:pb-6">
        <p className="text-muted-foreground">{text.intro}</p>
        {list.isPending ? (
          <Skeleton className="h-48 rounded-xl" aria-label="Loading" />
        ) : list.isError && !list.data ? (
          <EmptyState icon={TriangleAlertIcon} tone="destructive" title="Couldn't load this list" actions={<Button onClick={() => list.refetch()} disabled={list.isFetching}>{list.isFetching ? <Spinner /> : <RotateCwIcon />} Try again</Button>}>
            {errorMessage(list.error)}
          </EmptyState>
        ) : !list.data?.length ? (
          <EmptyState icon={text.icon} title={text.emptyTitle} actions={<Button variant="outline" asChild><Link href="/jobs">Go to Jobs</Link></Button>}>
            {text.empty}
          </EmptyState>
        ) : (
          <ItemGroup className="gap-0 overflow-hidden rounded-xl border bg-card shadow-sm">
            {list.data.map((job, i) => {
              const link = job.sources.find((s) => safeHttpUrl(s.url))
              return (
                <React.Fragment key={job.id}>
                  {i > 0 && <ItemSeparator className="my-0" />}
                  <Item role="listitem" className="rounded-none">
                    <ItemMedia>
                      <CompanyTile name={job.company} className="size-8 text-xs" />
                    </ItemMedia>
                    <ItemContent className="min-w-48">
                      <ItemTitle>{job.title}</ItemTitle>
                      <ItemDescription>
                        {[job.company, job.location, job.workMode && workModeLabel[job.workMode], job.sources[0]?.platform, status === "dismissed" && `Dismissed ${longDate(job.markedAt)}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </ItemDescription>
                    </ItemContent>
                    {status === "applied" && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CircleCheckIcon className="size-3.5 text-brand" aria-hidden />
                        Marked applied {longDate(job.markedAt)}
                      </span>
                    )}
                    <ItemActions>
                      {link && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={link.url} target="_blank" rel="noopener noreferrer">
                            Job link <ExternalLinkIcon aria-hidden />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => restore(job, status)} aria-label={`Undo ${job.title}`}>
                        <Undo2Icon aria-hidden /> Undo
                      </Button>
                    </ItemActions>
                  </Item>
                </React.Fragment>
              )
            })}
          </ItemGroup>
        )}
      </div>
    </>
  )
}
