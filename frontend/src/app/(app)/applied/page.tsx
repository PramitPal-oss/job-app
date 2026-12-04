import type { Metadata } from "next"
import { Suspense } from "react"

import { TrackedList } from "@/features/tracking/tracked-list"

export const metadata: Metadata = { title: "Applied" }

export default function AppliedPage() {
  return (
    <Suspense>
      <TrackedList status="applied" />
    </Suspense>
  )
}
