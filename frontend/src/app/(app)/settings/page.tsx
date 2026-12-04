import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"
import { ThemeToggle } from "@/features/theme/theme-toggle"

export const metadata: Metadata = { title: "Profile & Preferences" }

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Profile & Preferences" />
      <div className="grid justify-items-start gap-4 px-4 md:px-8">
        <ThemeToggle />
        <p className="text-muted-foreground">Profile and preferences are built in phase 8.</p>
      </div>
    </>
  )
}
