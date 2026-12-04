"use client"

import { useQuery } from "@tanstack/react-query"
import { ClockIcon, InfoIcon, RotateCwIcon, XIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { getFacets } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { JobFilters, JobList } from "@/lib/api/types"
import { clock, updatedLabel } from "@/lib/format"
import { cn } from "@/lib/utils"
import { FacetedFilter } from "./faceted-filter"
import { FilterSheet } from "./filter-sheet"
import { filterGroups, modeLabel, postedOptions } from "./filter-options"
import { SearchBox } from "./search-box"
import { activeFilterCount, emptyFilters } from "./use-job-filters"

type Props = {
  filters: JobFilters
  meta?: JobList["meta"]
  onChange: (patch: Partial<JobFilters>) => void
  refresh: { run: () => void; busy: boolean; wait: number; disabled: boolean }
}

export function JobsToolbar({ filters, meta, onChange, refresh }: Props) {
  const [wantFacets, setWantFacets] = React.useState(false)
  const facets = useQuery({ queryKey: keys.facets(filters), queryFn: () => getFacets(filters), enabled: wantFacets })
  const posted = postedOptions.find((o) => o.value === filters.postedWithin)

  const chips = [
    ...(["location", "workMode", "source"] as const).flatMap((key) =>
      filters[key].map((value) => ({
        label: key === "workMode" ? modeLabel(value) : value,
        remove: () => onChange({ [key]: filters[key].filter((v) => v !== value) }),
      }))
    ),
    ...(posted ? [{ label: posted.label, remove: () => onChange({ postedWithin: null }) }] : []),
  ]

  const refreshLabel = refresh.busy ? "Refreshing…" : refresh.wait > 0 ? `Refresh in ${clock(refresh.wait)}` : "Refresh"

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={filters.search} onChange={(search) => onChange({ search })} />
        <div className="md:hidden">
          <FilterSheet filters={filters} onApply={onChange} />
        </div>
        <Select value={filters.sort} onValueChange={(sort) => onChange({ sort: sort as JobFilters["sort"] })}>
          <SelectTrigger className="bg-card max-md:hidden" aria-label="Sort">
            <span className="text-muted-foreground">Sort:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="best">Best match</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={refresh.run} disabled={refresh.disabled || refresh.busy || refresh.wait > 0} aria-busy={refresh.busy} aria-describedby="refresh-cost">
          {refresh.busy ? <Spinner /> : <RotateCwIcon aria-hidden />}
          {refreshLabel}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 max-md:hidden">
        {filterGroups(facets.data, filters).map((group) => (
          <FacetedFilter
            key={group.key}
            title={group.title}
            options={[...group.options]}
            selected={filters[group.key]}
            onOpen={() => setWantFacets(true)}
            onChange={(values) => onChange({ [group.key]: values })}
          />
        ))}
        <FacetedFilter title="Posted" single options={postedOptions} selected={filters.postedWithin ? [filters.postedWithin] : []} onChange={([v]) => onChange({ postedWithin: (v as JobFilters["postedWithin"]) ?? null })} />
        {activeFilterCount(filters) > 0 && (
          <Button variant="ghost" size="sm" onClick={() => onChange({ ...emptyFilters, search: filters.search })}>
            Reset <XIcon aria-hidden />
          </Button>
        )}
      </div>

      {/* Phones pick filters in a sheet, so show what is active here. */}
      {activeFilterCount(filters) > 0 && (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-1.5 md:hidden">
          {chips.map((chip) => (
            <li key={chip.label}>
              <button type="button" onClick={chip.remove} aria-label={`Remove filter ${chip.label}`} className="inline-flex h-[26px] items-center gap-1 rounded-full bg-brand-soft pr-1.5 pl-2.5 text-xs font-medium text-brand-ink">
                {chip.label}
                <XIcon className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {meta && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="size-[13px]" aria-hidden />
            {meta.lastUpdatedAt ? `Updated ${updatedLabel(meta.lastUpdatedAt)}` : "Not searched yet"}
          </span>
          <Count label="Job searches this month" {...meta.usage} />
          <Count label="AI uses today" {...meta.aiUsage} />
          {meta.refreshCost > 0 && (
            <span id="refresh-cost" className="inline-flex items-center gap-1.5 sm:ml-auto">
              <InfoIcon className="size-[13px]" aria-hidden />
              Refresh uses {meta.refreshCost} of your {meta.usage.limit - meta.usage.used} remaining searches
            </span>
          )}
        </div>
      )}
    </div>
  )
}

/** "14/200"; turns into a warning, in words and colour, when used up. */
function Count({ label, used, limit }: { label: string; used: number; limit: number }) {
  const full = used >= limit
  return (
    <span className={cn("inline-flex items-center gap-1.5", full && "font-semibold text-warning-ink")}>
      {label}
      <b className={cn("font-mono font-medium", !full && "text-foreground")}>
        {used}/{limit}
      </b>
      {full && <span>(used up)</span>}
    </span>
  )
}
