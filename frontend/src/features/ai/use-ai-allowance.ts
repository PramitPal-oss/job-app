"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import * as React from "react"

import { getAiLimits } from "@/lib/api/endpoints"
import type { AiFeature } from "@/lib/api/types"
import { useCountdown } from "@/lib/hooks"

const KEY = ["ai-limits"]

/** "5 h 12 min", "12 min" or "25 s". */
export function waitLabel(seconds: number) {
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.ceil(seconds / 60)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

/**
 * Whether an AI button may be pressed, and what to tell the person. The server enforces the same
 * limits; this only avoids pressing a button that would be refused.
 */
export function useAiAllowance(feature: AiFeature) {
  const client = useQueryClient()
  const query = useQuery({ queryKey: KEY, queryFn: getAiLimits, staleTime: 0 })
  const data = query.data
  const state = data?.features[feature]
  // Counted down from when the answer arrived.
  const until = state?.cooldown ? query.dataUpdatedAt + state.cooldown * 1000 : 0
  const cooling = useCountdown(until)
  const left = state ? Math.max(0, state.limit - state.used) : null

  const refresh = React.useCallback(() => client.invalidateQueries({ queryKey: KEY }), [client])

  let message: string | null = null
  if (data && state) {
    if (left === 0) message = `No uses left today. Available again in ${waitLabel(data.resetsIn)}.`
    else if (data.appLimitReached) message = `The app's daily AI limit is reached. Available again in ${waitLabel(data.resetsIn)}.`
    else if (cooling > 0) message = `Available again in ${waitLabel(cooling)}. ${left} of ${state.limit} left today.`
    else message = `${left} of ${state.limit} left today. Resets in ${waitLabel(data.resetsIn)}.`
  }

  return { blocked: left === 0 || Boolean(data?.appLimitReached) || cooling > 0, message, refresh }
}
