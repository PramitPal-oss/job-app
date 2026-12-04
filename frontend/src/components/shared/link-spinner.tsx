"use client"

import { useLinkStatus } from "next/link"

import { Spinner } from "@/components/ui/spinner"

/** Place inside a <Link>: shows a spinner while the next page loads, otherwise the icon. */
export function LinkSpinner({ children, className }: { children?: React.ReactNode; className?: string }) {
  const { pending } = useLinkStatus()
  return pending ? <Spinner className={className} /> : (children ?? null)
}
