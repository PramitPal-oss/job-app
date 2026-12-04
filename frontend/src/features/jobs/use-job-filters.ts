"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import * as React from "react"

import { filterParams } from "@/lib/api/endpoints"
import type { JobFilters, PostedWithin } from "@/lib/api/types"

export const emptyFilters = { search: "", location: [], workMode: [], source: [], postedWithin: null } satisfies Partial<JobFilters>

export function parseFilters(params: { get(name: string): string | null }): JobFilters {
  const list = (name: string) => params.get(name)?.split(",").filter(Boolean) ?? []
  const posted = params.get("postedWithin")
  return {
    search: params.get("search") ?? "",
    location: list("location"),
    workMode: list("workMode"),
    source: list("source"),
    postedWithin: ["24h", "3d", "7d"].includes(posted ?? "") ? (posted as PostedWithin) : null,
    sort: params.get("sort") === "newest" ? "newest" : "best",
  }
}

export const activeFilterCount = (f: JobFilters) => f.location.length + f.workMode.length + f.source.length + (f.postedWithin ? 1 : 0)

/** Filters, sort and the open job live in the URL, so reload, back and sharing a view work. */
export function useJobFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const filters = React.useMemo(() => parseFilters(params), [params])
  const selectedId = params.get("job")

  const url = (next: JobFilters, job: string | null) => {
    const p = filterParams(next)
    if (job) p.set("job", job)
    return p.size ? `${pathname}?${p}` : pathname
  }

  return {
    filters,
    selectedId,
    setFilters: (patch: Partial<JobFilters>) => router.replace(url({ ...filters, ...patch }, selectedId), { scroll: false }),
    // Opening pushes, so the browser's Back closes the details on a phone.
    openJob: (id: string) => router.push(url(filters, id), { scroll: false }),
    // Moving to a neighbour replaces, so Back still closes the details in one step.
    selectJob: (id: string) => router.replace(url(filters, id), { scroll: false }),
    closeJob: () => router.replace(url(filters, null), { scroll: false }),
  }
}
