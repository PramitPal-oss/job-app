import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "Jobs" }

export default function JobsPage() {
  return (
    <>
      <PageHeader title="Jobs" />
      <p className="px-4 text-muted-foreground md:px-8">This screen is built in phase 6.</p>
    </>
  )
}
