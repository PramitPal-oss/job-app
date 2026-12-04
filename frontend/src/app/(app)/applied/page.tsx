import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"

export const metadata: Metadata = { title: "Applied" }

export default function AppliedPage() {
  return (
    <>
      <PageHeader title="Applied" />
      <p className="px-4 text-muted-foreground md:px-8">This screen is built in phase 7.</p>
    </>
  )
}
