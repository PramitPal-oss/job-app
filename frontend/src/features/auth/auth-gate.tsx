"use client"

import { RotateCcwIcon, WifiOffIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ApiError } from "@/lib/api/client"
import { useMe } from "@/lib/api/queries"

/**
 * Client-side guard: the auth cookies belong to the API, so the Next server can't see them.
 * The API is what actually protects the data.
 */
export function AuthGate({ children, requireProfile }: { children: React.ReactNode; requireProfile?: boolean }) {
  const router = useRouter()
  const me = useMe()
  const signedOut = me.error instanceof ApiError && me.error.status === 401
  const needsOnboarding = Boolean(requireProfile && me.data && !me.data.profileConfirmed)

  React.useEffect(() => {
    // Sign-out redirects happen in providers.tsx, which knows whether a session expired.
    if (needsOnboarding) router.replace("/onboarding/cv")
  }, [needsOnboarding, router])

  if (me.isError && !signedOut && !me.data) {
    return (
      <div className="grid min-h-svh place-items-center">
        <EmptyState
          icon={WifiOffIcon}
          tone="destructive"
          title="Can't reach Job Tracker"
          actions={
            <Button onClick={() => me.refetch()}>
              <RotateCcwIcon /> Try again
            </Button>
          }
        >
          Check your connection and try again.
        </EmptyState>
      </div>
    )
  }
  if (!me.data || signedOut || needsOnboarding) {
    return (
      <div className="grid min-h-svh w-full place-items-center">
        <Spinner className="size-6" />
      </div>
    )
  }
  return children
}
