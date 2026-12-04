"use client"

import { useMutation, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { errorMessage } from "@/features/auth/messages"
import { forgetPending } from "@/features/jobs/opened-jobs"
import { clearJobStatus, markJob } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { Dashboard, JobCounts, JobList, TrackedJob, TrackedStatus } from "@/lib/api/types"

// One toast at a time: a new one replaces the old.
const TOAST = "job-action"

type Target = { id: string; title: string }
type Change = { job: Target; to: TrackedStatus | null; from?: TrackedStatus; quiet?: boolean }

/** Shows the result at once and returns a function that puts everything back. */
export async function applyOptimistically(client: QueryClient, { job, to, from }: Change) {
  await client.cancelQueries({ queryKey: keys.jobs })
  const snapshot = client.getQueriesData({ queryKey: keys.jobs })

  if (to) {
    client.setQueriesData<InfiniteData<JobList>>({ queryKey: ["jobs", "list"] }, (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.filter((i) => i.id !== job.id),
          meta: { ...page.meta, total: page.meta.total - (page.items.some((i) => i.id === job.id) ? 1 : 0) },
        })),
      }
    )
  }
  if (from) client.setQueryData<TrackedJob[]>(keys.tracked(from), (items) => items?.filter((i) => i.id !== job.id))
  if (to) {
    client.setQueryData<Dashboard>(keys.dashboard, (data) => {
      if (!data?.strong.top.some((j) => j.id === job.id)) return data
      return { ...data, strong: { ...data.strong, count: data.strong.count - 1, top: data.strong.top.filter((j) => j.id !== job.id) } }
    })
  }
  client.setQueryData<JobCounts>(keys.counts, (counts) => {
    if (!counts) return counts
    const next = { ...counts }
    if (to) next[to] += 1
    else next.jobs += 1
    if (from) next[from] -= 1
    else if (to) next.jobs -= 1
    return next
  })

  return () => snapshot.forEach(([key, data]) => client.setQueryData(key, data))
}

export function useJobActions() {
  const client = useQueryClient()
  const change = useMutation({
    mutationFn: ({ job, to }: Change) => (to ? markJob(job.id, to) : clearJobStatus(job.id)),
    onMutate: async (input: Change) => {
      const rollback = await applyOptimistically(client, input)
      const { job, to, from, quiet } = input
      if (!quiet) {
        const message = to === "applied" ? "Moved to Applied" : to === "dismissed" ? `Dismissed "${job.title}"` : "Moved back to Jobs"
        toast.success(message, {
          id: TOAST,
          // Undo puts the job back where it was.
          action: { label: "Undo", onClick: () => change.mutate({ job, to: from ?? null, from: to ?? undefined, quiet: !from }) },
        })
      }
      return { rollback }
    },
    onError: (error, _input, context) => {
      context?.rollback()
      toast.error(`That didn't save. ${errorMessage(error)}`, { id: TOAST, action: undefined })
    },
    onSettled: () => client.invalidateQueries({ queryKey: keys.jobs }),
  })

  return {
    mark: (job: Target, to: TrackedStatus) => {
      forgetPending(job.id)
      change.mutate({ job, to })
    },
    restore: (job: Target, from: TrackedStatus) => change.mutate({ job, to: null, from }),
  }
}
