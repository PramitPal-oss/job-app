import type { Metadata } from "next"
import { Suspense } from "react"

import { ReviewProfile } from "@/features/onboarding/review-profile"

export const metadata: Metadata = { title: "Review your profile" }

export default function Page() {
  return (
    <Suspense>
      <ReviewProfile />
    </Suspense>
  )
}
