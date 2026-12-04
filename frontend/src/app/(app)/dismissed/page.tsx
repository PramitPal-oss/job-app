import type { Metadata } from "next"

import { TrackedList } from "@/features/tracking/tracked-list"

export const metadata: Metadata = { title: "Dismissed" }

export default function DismissedPage() {
  return <TrackedList status="dismissed" />
}
