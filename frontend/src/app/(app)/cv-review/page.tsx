import type { Metadata } from "next"

import { CvReviewView } from "@/features/cv-review/cv-review-view"

export const metadata: Metadata = { title: "CV review" }

export default function CvReviewPage() {
  return <CvReviewView />
}
