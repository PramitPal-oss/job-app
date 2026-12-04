import type { Metadata } from "next"
import { Suspense } from "react"

import { PreferencesStep } from "@/features/onboarding/preferences-step"

export const metadata: Metadata = { title: "Job preferences" }

export default function Page() {
  return (
    <Suspense>
      <PreferencesStep />
    </Suspense>
  )
}
