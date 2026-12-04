"use client"

import { useQuery } from "@tanstack/react-query"
import { SearchIcon } from "lucide-react"
import { useWatch, type Control } from "react-hook-form"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { getSearchLimits } from "@/lib/api/endpoints"
import type { PreferencesFormValues } from "./schemas"

/** What the chosen titles and cities cost, so nothing is skipped without the person knowing. */
export function searchPlan(titles: number, cities: number, perRefresh: number) {
  const total = titles * Math.max(cities, 1)
  if (!titles || !perRefresh) return null
  if (total <= perRefresh) return `${total} ${total === 1 ? "search" : "searches"} per refresh: every title and city is covered each time.`
  return `${total} title and city combinations, ${perRefresh} searched per refresh. All are covered every ${Math.ceil(total / perRefresh)} refreshes.`
}

export function SearchPlan({ control }: { control: Control<PreferencesFormValues> }) {
  const [titles, locations] = useWatch({ control, name: ["titles", "locations"] })
  const limit = useQuery({ queryKey: ["search-limits"], queryFn: getSearchLimits, staleTime: Infinity })
  const text = searchPlan(titles.length, locations.length, limit.data ?? 0)
  if (!text) return null
  return (
    <Alert variant="info" role="status">
      <SearchIcon />
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  )
}
