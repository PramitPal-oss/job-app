import type { Metadata } from "next"
import { Suspense } from "react"

import { TrackedList } from "@/features/tracking/tracked-list"

export const metadata: Metadata = { title: "Dismissed" }

export default function DismissedPage() {
  return (
    <Suspense>
      <TrackedList status="dismissed" />
    </Suspense>
  )
}
