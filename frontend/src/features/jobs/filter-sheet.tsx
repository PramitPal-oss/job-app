"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { SlidersHorizontalIcon } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { getFacets } from "@/lib/api/endpoints"
import { keys } from "@/lib/api/queries"
import type { JobFilters } from "@/lib/api/types"
import { filterGroups, postedOptions } from "./filter-options"
import { activeFilterCount, emptyFilters } from "./use-job-filters"

/** Phones: filters and sort in a bottom sheet, applied together. */
export function FilterSheet({ filters, onApply }: { filters: JobFilters; onApply: (f: JobFilters) => void }) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState(filters)
  const facets = useQuery({ queryKey: keys.facets(draft), queryFn: () => getFacets(draft), enabled: open, placeholderData: keepPreviousData })
  const count = activeFilterCount(filters)

  const toggle = (key: "location" | "workMode" | "source", value: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(value) ? d[key].filter((v) => v !== value) : [...d[key], value] }))

  const row = (id: string, label: string, checked: boolean, onChange: () => void, count?: number) => (
    <div key={id} className="flex min-h-11 items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="flex-1 font-normal">
        {label}
      </Label>
      {count !== undefined && <span className="font-mono text-xs text-muted-foreground">{count}</span>}
    </div>
  )

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(filters)
        setOpen(next)
      }}
    >
      <SheetTrigger asChild>
        <Button variant="outline">
          <SlidersHorizontalIcon aria-hidden /> Filters
          {count > 0 && <Badge variant="secondary">{count}</Badge>}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85svh] gap-0 rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription className="sr-only">Sort and filter the job list</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <fieldset className="border-b pb-2">
            <legend className="py-2 text-xs text-muted-foreground">Sort by</legend>
            {(["best", "newest"] as const).map((sort) => (
              <label key={sort} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="sort" className="size-4 accent-primary" checked={draft.sort === sort} onChange={() => setDraft((d) => ({ ...d, sort }))} />
                {sort === "best" ? "Best match" : "Newest"}
              </label>
            ))}
          </fieldset>
          {filterGroups(facets.data, draft).map((group) => (
            <fieldset key={group.key} className="border-b pb-2">
              <legend className="py-2 text-xs text-muted-foreground">{group.title}</legend>
              {group.options.map((o) => row(`f-${group.key}-${o.value}`, o.label, draft[group.key].includes(o.value), () => toggle(group.key, o.value), o.count))}
            </fieldset>
          ))}
          <fieldset className="pb-2">
            <legend className="py-2 text-xs text-muted-foreground">Posted</legend>
            {postedOptions.map((o) =>
              row(`f-posted-${o.value}`, o.label, draft.postedWithin === o.value, () =>
                setDraft((d) => ({ ...d, postedWithin: d.postedWithin === o.value ? null : (o.value as JobFilters["postedWithin"]) }))
              )
            )}
          </fieldset>
        </div>
        <SheetFooter className="flex-row border-t">
          <Button variant="ghost" onClick={() => setDraft((d) => ({ ...d, ...emptyFilters, search: d.search }))}>
            Reset
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              onApply(draft)
              setOpen(false)
            }}
          >
            {facets.data ? `Show ${facets.data.total} ${facets.data.total === 1 ? "job" : "jobs"}` : "Show jobs"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
