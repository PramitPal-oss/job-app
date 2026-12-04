"use client"

import { useQuery } from "@tanstack/react-query"
import { ChevronRightIcon, FileCheckIcon } from "lucide-react"
import Link from "next/link"

import { LinkSpinner } from "@/components/shared/link-spinner"
import { getCvReview } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import { updatedLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

/** The way into CV review where there is no sidebar link. */
export function CvReviewEntry({ className }: { className?: string }) {
  const review = useQuery({ queryKey: keys.cvReview, queryFn: getCvReview }).data
  const todo = review?.items.filter((i) => !i.done).length

  return (
    <Link href="/cv-review" className={cn("flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm hover:bg-accent", className)}>
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-ink">
        <FileCheckIcon className="size-5" aria-hidden />
      </span>
      <span className="grid min-w-0 flex-1">
        <strong className="text-sm font-semibold">{review ? "CV review" : "Review your CV"}</strong>
        <span className="text-[13px] text-muted-foreground">
          {review ? `Last reviewed ${updatedLabel(review.reviewedAt)} · ${todo} of ${review.items.length} to do` : "Get suggestions to improve it, most important first."}
        </span>
      </span>
      <LinkSpinner>
        <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
      </LinkSpinner>
    </Link>
  )
}
