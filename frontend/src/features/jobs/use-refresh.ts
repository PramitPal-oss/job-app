"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import * as React from "react"

import { errorMessage } from "@/features/auth/messages"
import { ApiError } from "@/lib/api/client"
import { refreshJobs } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import { useCountdown } from "@/lib/hooks"
import { cooldownUntil, startCooldown, subscribeCooldown } from "./cooldown"

export function useRefresh() {
  const client = useQueryClient()
  const until = React.useSyncExternalStore(subscribeCooldown, cooldownUntil, () => 0)
  const wait = useCountdown(until)
  const request = useMutation({
    mutationFn: refreshJobs,
    onSuccess: async ({ retryAfter }) => {
      startCooldown(retryAfter)
      // meta.refreshing now drives the polling.
      await client.invalidateQueries({ queryKey: keys.jobs })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "REFRESH_COOLDOWN" && error.retryAfter) startCooldown(error.retryAfter)
    },
  })
  const error = request.error instanceof ApiError && request.error.code === "REFRESH_COOLDOWN" ? null : request.error

  return { run: () => request.mutate(), pending: request.isPending, wait, error: error ? errorMessage(error) : null }
}
