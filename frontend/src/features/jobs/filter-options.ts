import type { Facet, JobFacets, JobFilters } from "@/lib/api/types"
import { workModeLabel } from "@/lib/format"
import type { FacetOption } from "./faceted-filter"

export const postedOptions: FacetOption[] = [
  { value: "24h", label: "Last 24 hours" },
  { value: "3d", label: "Last 3 days" },
  { value: "7d", label: "Last 7 days" },
]

/** Facet counts as options. A selected value with no results stays listed, so it can be removed. */
function toOptions(facets: Facet[] = [], selected: string[], label: (v: string) => string = (v) => v): FacetOption[] {
  const options = facets.map((f) => ({ value: f.value, label: label(f.value), count: f.count }))
  for (const value of selected) {
    if (!options.some((o) => o.value.toLowerCase() === value.toLowerCase())) options.push({ value, label: label(value), count: 0 })
  }
  return options
}

export const modeLabel = (v: string) => workModeLabel[v as keyof typeof workModeLabel] ?? v

export function filterGroups(facets: JobFacets | undefined, filters: JobFilters) {
  return [
    { key: "location", title: "Location", options: toOptions(facets?.locations, filters.location) },
    { key: "workMode", title: "Work mode", options: toOptions(facets?.workModes, filters.workMode, modeLabel) },
    { key: "source", title: "Source", options: toOptions(facets?.sources, filters.source) },
  ] as const
}
