import type { Metadata } from "next"

import { TrackedList } from "@/features/tracking/tracked-list"

export const metadata: Metadata = { title: "Applied" }

export default function AppliedPage() {
  return <TrackedList status="applied" />
}
