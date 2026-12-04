import { describe, expect, it } from "vitest"

import { splitDescription } from "@/features/jobs/about-role"
import { groupByScore } from "@/features/jobs/jobs-view"
import { sampleJobs } from "@/mocks/data"
import { cvFileError } from "@/components/shared/drop-zone"
import { parseFilters } from "@/features/jobs/use-job-filters"
import { toPreferencesInput, toProfileForm, toProfileInput, preferencesFormSchema } from "@/features/profile/schemas"
import { filterParams } from "@/lib/api/endpoints"
import { jobDate, safeHttpUrl } from "@/lib/format"
import { sampleProfile, samplePreferences } from "@/mocks/data"

describe("formatting and safety", () => {
  it('says "Found" when the source gave no posting date', () => {
    const now = new Date("2026-12-04T12:00:00Z")
    expect(jobDate({ postedAt: "2026-12-02T12:00:00Z", firstSeenAt: "2026-12-04T12:00:00Z" }, now)).toBe("Posted 2 days ago")
    expect(jobDate({ postedAt: null, firstSeenAt: "2026-12-04T11:00:00Z" }, now)).toBe("Found today")
  })

  it("turns leading label lines into a table, and nothing else", () => {
    const { facts, rest } = splitDescription("Role: Engineer\n\nTeam: Product\nWe build things: fast.\n- One")
    expect(facts).toEqual([["Role", "Engineer"], ["Team", "Product"]])
    expect(rest).toBe("We build things: fast.\n- One")
    expect(splitDescription("About us: one line only\nMore text").facts).toEqual([])
  })

  it("groups jobs into score bands without losing any", () => {
    const groups = groupByScore(sampleJobs())
    expect(groups.map((g) => [g.name, g.jobs.length])).toEqual([["Strong match", 1], ["Good match", 1], ["Other matches", 2]])
  })

  it("allows only http links", () => {
    expect(safeHttpUrl("https://x.invalid")).toBe(true)
    expect(safeHttpUrl("javascript:alert(1)")).toBe(false)
    expect(safeHttpUrl("data:text/html,x")).toBe(false)
  })

  it("accepts only PDF or DOCX up to 5 MB", () => {
    expect(cvFileError(new File(["x"], "cv.pdf"))).toBeNull()
    expect(cvFileError(new File(["x"], "cv.exe"))).toMatch(/isn't a PDF or DOCX/)
    expect(cvFileError(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "cv.docx"))).toMatch(/over 5 MB/)
  })

  it("round-trips filters through the URL", () => {
    const filters = parseFilters(new URLSearchParams("search=react&location=Kolkata,Pune&postedWithin=3d&sort=newest&workMode=remote"))
    expect(parseFilters(filterParams(filters))).toEqual(filters)
    expect(parseFilters(new URLSearchParams("postedWithin=bogus&sort=bogus"))).toMatchObject({ postedWithin: null, sort: "best" })
  })

  it("round-trips the whole profile and converts number fields", () => {
    const { headline, topSkills, summary, skills, titles, yearsExperience, workHistory, education, projects } = sampleProfile
    const input = { headline, topSkills, summary, skills, titles, yearsExperience, workHistory, education, projects }
    expect(toProfileInput(toProfileForm(input))).toEqual(input)
    const form = { ...samplePreferences, noticePeriod: "30" as const, minExperience: "", maxExperience: "4" }
    expect(toPreferencesInput(form)).toMatchObject({ minExperience: null, maxExperience: 4 })
    expect(preferencesFormSchema.safeParse({ ...form, minExperience: "9" }).success).toBe(false)
    expect(preferencesFormSchema.safeParse({ ...form, locations: [] }).success).toBe(false)
    expect(preferencesFormSchema.safeParse({ ...form, titles: ["a", "b", "c", "d"] }).success).toBe(false)
  })
})
