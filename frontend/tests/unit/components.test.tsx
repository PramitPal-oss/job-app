import { QueryClient, QueryClientProvider, type InfiniteData } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import * as React from "react"
import { describe, expect, it, vi } from "vitest"

import { ChipInput } from "@/components/shared/chip-input"
import { ScoreBadge } from "@/components/shared/score-ring"
import { SkillChips } from "@/components/shared/skill-chips"
import { ApplyPrompt } from "@/features/tracking/apply-prompt"
import { rememberOpened } from "@/features/jobs/opened-jobs"
import { applyOptimistically } from "@/features/tracking/use-job-actions"
import { keys } from "@/lib/api/queries"
import type { JobCounts, JobList } from "@/lib/api/types"
import { sampleJobs } from "@/mocks/data"

window.matchMedia ??= (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList

describe("shared components", () => {
  it("labels scores and skills in words, not colour alone", () => {
    render(
      <>
        <ScoreBadge value={58} kind="basic" />
        <SkillChips matched={["React"]} missing={["AWS"]} />
      </>
    )
    expect(screen.getByRole("img", { name: "Basic score 58 out of 100" })).toBeInTheDocument()
    expect(screen.getByRole("list", { name: "Matched skills" })).toHaveTextContent("Matched: React")
    expect(screen.getByRole("list", { name: "Missing skills" })).toHaveTextContent("Missing: AWS")
  })

  it("adds chips with Enter or comma, ignores duplicates and removes them", async () => {
    function Harness() {
      const [value, setValue] = React.useState<string[]>([])
      return <ChipInput id="x" value={value} onChange={setValue} placeholder="Add" />
    }
    render(<Harness />)
    const input = screen.getByPlaceholderText("Add")
    await userEvent.type(input, "React{Enter}react{Enter}Node,")
    expect(screen.getAllByRole("button", { name: /^Remove/ })).toHaveLength(2)
    await userEvent.type(input, "{Backspace}")
    await userEvent.click(screen.getByRole("button", { name: "Remove React" }))
    expect(screen.queryAllByRole("button", { name: /^Remove/ })).toHaveLength(0)
  })
})

const opened = { id: "j1", title: "Dev", company: "Acme", location: "Kolkata", source: "Naukri" }

function renderPrompt() {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <ApplyPrompt />
    </QueryClientProvider>
  )
}

describe('"Did you apply?"', () => {
  it("asks on return, starts on Yes, and marks nothing on Escape", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    renderPrompt()
    rememberOpened(opened)
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    window.dispatchEvent(new Event("focus"))
    expect(await screen.findByRole("alertdialog", { name: "Did you apply?" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Yes, I applied/ })).toHaveFocus()
    await userEvent.keyboard("{Escape}")
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()

    // Once per job per session.
    rememberOpened(opened)
    window.dispatchEvent(new Event("focus"))
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    fetchSpy.mockRestore()
  })
})

describe("optimistic update", () => {
  it("removes the job at once and can roll everything back", async () => {
    const client = new QueryClient()
    const items = sampleJobs()
    const key = keys.jobList({})
    const data = { pageParams: [null], pages: [{ items, nextCursor: null, meta: { total: items.length } }] } as unknown as InfiniteData<JobList>
    client.setQueryData(key, data)
    client.setQueryData<JobCounts>(keys.counts, { jobs: 4, applied: 0, dismissed: 0 })

    const rollback = await applyOptimistically(client, { job: items[0]!, to: "applied" })
    expect(client.getQueryData<InfiniteData<JobList>>(key)!.pages[0]!.items).toHaveLength(3)
    expect(client.getQueryData(keys.counts)).toEqual({ jobs: 3, applied: 1, dismissed: 0 })

    rollback()
    expect(client.getQueryData(key)).toEqual(data)
    expect(client.getQueryData(keys.counts)).toEqual({ jobs: 4, applied: 0, dismissed: 0 })
  })
})
