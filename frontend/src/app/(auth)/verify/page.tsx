import type { Metadata } from "next"

import { VerifyScreen } from "@/features/auth/verify-screen"

export const metadata: Metadata = { title: "Check your email" }

export default function VerifyPage() {
  return <VerifyScreen />
}
