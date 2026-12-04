import type { Metadata } from "next"
import { Suspense } from "react"

import { CvUpload } from "@/features/onboarding/cv-upload"

export const metadata: Metadata = { title: "Upload your CV" }

export default function Page() {
  return (
    <Suspense>
      <CvUpload />
    </Suspense>
  )
}
