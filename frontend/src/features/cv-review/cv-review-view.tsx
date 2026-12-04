"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeftIcon, InfoIcon, RotateCwIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useAiAllowance } from "@/features/ai/use-ai-allowance"
import { errorMessage } from "@/features/auth/messages"
import { ApiError } from "@/lib/api/client"
import { deleteCvReview, getAiLimits, getCvReview, markReviewItem, reviewCv } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { CvReview, ReviewItem } from "@/lib/api/types"
import { updatedLabel } from "@/lib/format"
import { Results } from "./results"
import { Upload } from "./upload"

/** The server reports no progress, so the steps are listed, not ticked off. */
function Reviewing({ percent, onCancel }: { percent: number; onCancel: () => void }) {
  return (
    <section role="status" className="grid max-w-xl gap-4 rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <Spinner className="mt-1" />
        <div>
          <h2 className="font-semibold">Reviewing your CV</h2>
          <p className="text-[13px] text-muted-foreground">{percent < 100 ? `Uploading… ${percent}%` : "This can take up to a minute. Keep this page open."}</p>
        </div>
      </div>
      <ul className="grid list-disc gap-1 pl-5 text-[13px] text-muted-foreground">
        <li>Reading your file</li>
        <li>Removing emails, phone numbers and links</li>
        <li>Running basic checks</li>
        <li>AI is reviewing your CV</li>
      </ul>
      {percent < 100 && (
        <Button variant="ghost" size="sm" className="justify-self-start" onClick={onCancel}>
          Cancel
        </Button>
      )}
    </section>
  )
}

/** When today's reviews come back, in the reader's own time. */
function useResetTime() {
  const query = useQuery({ queryKey: ["ai-limits"], queryFn: getAiLimits })
  const features = query.data?.features.review
  return {
    left: features ? Math.max(0, features.limit - features.used) : null,
    limit: features?.limit,
    resetsAt: query.data && new Date(query.dataUpdatedAt + query.data.resetsIn * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  }
}

export function CvReviewView() {
  const client = useQueryClient()
  const query = useQuery({ queryKey: keys.cvReview, queryFn: getCvReview })
  const allowance = useAiAllowance("review")
  const { left, limit, resetsAt } = useResetTime()
  const [again, setAgain] = React.useState(false)
  const [percent, setPercent] = React.useState<number | null>(null)
  const [error, setError] = React.useState<{ message: string; unreadable: boolean } | null>(null)
  // Held in memory only, so "try again" doesn't need a second pick.
  const [lastFile, setLastFile] = React.useState<File | null>(null)
  const abort = React.useRef<AbortController | null>(null)
  React.useEffect(() => () => abort.current?.abort(), [])

  const review = query.data

  async function start(file: File) {
    setError(null)
    setPercent(0)
    setLastFile(file)
    abort.current = new AbortController()
    try {
      client.setQueryData(keys.cvReview, await reviewCv(file, setPercent, abort.current.signal))
      setAgain(false)
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const code = err instanceof ApiError ? err.code : ""
        const aiDown = ["AI_UNAVAILABLE", "AI_BUSY", "AI_LIMIT_REACHED"].includes(code)
        setError({ message: aiDown ? "AI review isn't available right now. Your last review is unchanged, and this didn't use a review." : errorMessage(err), unreadable: code === "CV_UNREADABLE" })
        setAgain(Boolean(review))
      }
    } finally {
      setPercent(null)
      void allowance.refresh()
    }
  }

  async function mark(item: ReviewItem, done: boolean, announce = true) {
    const set = (value: boolean) =>
      client.setQueryData<CvReview | null>(keys.cvReview, (data) => data && { ...data, items: data.items.map((i) => (i.id === item.id ? { ...i, done: value } : i)) })
    set(done)
    if (announce && done) toast.success("Marked as done", { id: "cv-done", action: { label: "Undo", onClick: () => void mark(item, false, false) } })
    try {
      await markReviewItem(item.id, done)
    } catch (err) {
      set(!done)
      toast.error(`That didn't save. ${errorMessage(err)}`, { id: "cv-done", action: undefined })
    }
  }

  async function remove() {
    try {
      await deleteCvReview()
      client.setQueryData(keys.cvReview, null)
      setLastFile(null)
      toast.success("Review deleted.")
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const showResults = Boolean(review) && !again && percent === null
  const leftLabel = left === null ? null : `${left} of ${limit} reviews left today`

  let body: React.ReactNode
  if (percent !== null) {
    body = <Reviewing percent={percent} onCancel={() => abort.current?.abort()} />
  } else if (query.isPending) {
    body = (
      <div aria-busy="true" aria-label="Loading your review" className="grid gap-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    )
  } else if (query.isError && query.data === undefined) {
    body = (
      <EmptyState icon={TriangleAlertIcon} tone="destructive" title="We couldn't load your review" actions={<Button onClick={() => query.refetch()}><RotateCwIcon /> Try again</Button>}>
        {errorMessage(query.error)}
      </EmptyState>
    )
  } else if (showResults) {
    body = (
      <>
        {left === 0 && (
          <Alert variant="warning" role="status">
            <TriangleAlertIcon />
            <AlertTitle>You&apos;ve used today&apos;s {limit} reviews</AlertTitle>
            <AlertDescription>You can review again after {resetsAt}. Your last review stays below.</AlertDescription>
          </Alert>
        )}
        {review!.kind === "basic" && (
          <Alert role="status">
            <InfoIcon />
            <AlertTitle>AI review isn&apos;t available right now</AlertTitle>
            <AlertDescription>
              Here are the basic checks we ran without AI. Try again in a few minutes for the full review; this didn&apos;t use a review.
              <Button variant="outline" size="sm" className="mt-2 justify-self-start" disabled={allowance.blocked} onClick={() => (lastFile ? start(lastFile) : setAgain(true))}>
                Try AI review again
              </Button>
            </AlertDescription>
          </Alert>
        )}
        <Results key={review!.reviewedAt} review={review!} onDone={mark} />
      </>
    )
  } else {
    body = (
      <Upload
        blocked={allowance.blocked}
        allowance={allowance.message}
        error={error}
        onClearError={() => setError(null)}
        onReview={start}
        onBack={review ? () => { setAgain(false); setError(null) } : undefined}
      />
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <PageHeader title="CV review" />
      <div className="grid gap-4 px-4 pb-8 md:px-8">
        <Button variant="ghost" size="sm" className="justify-self-start md:hidden" asChild>
          <Link href="/settings">
            <ArrowLeftIcon aria-hidden /> Profile
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-auto text-[13px] text-muted-foreground">
            {showResults
              ? `Reviewed ${updatedLabel(review!.reviewedAt)} · Only this review is kept, not your file.`
              : "Get suggestions to improve your CV, most important first. You change your own file; we never edit or write it."}
          </p>
          {leftLabel && <span className="text-xs text-muted-foreground">{leftLabel}</span>}
          {showResults && (
            <>
              <Button variant="outline" disabled={allowance.blocked} title="Needs a new upload" onClick={() => setAgain(true)}>
                Review again
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="text-destructive-ink">
                    <Trash2Icon aria-hidden /> Delete review
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this review?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes the summary, the suggestions and the lines quoted from your CV. Your CV file was never stored. This can&apos;t be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={remove}>Delete review</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
        {body}
      </div>
    </div>
  )
}
