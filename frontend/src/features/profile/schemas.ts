import { z } from "zod"

import type { Preferences, ProfileInput } from "@/lib/api/types"

// Form values keep numbers as strings, as inputs do.
const years = z
  .string()
  .trim()
  .refine((v) => v === "" || (Number(v) >= 0 && Number(v) <= 60), "Enter a number from 0 to 60.")

const line = z.string().trim().max(160, "Keep it under 160 characters.")
const required = (message: string) => line.min(1, message)
const bullets = z.string().trim().max(6000, "Keep it under 6000 characters.")

export const profileFormSchema = z.object({
  headline: line,
  topSkills: z.array(z.string()).max(5),
  summary: z.string().trim().max(2000, "Keep it under 2000 characters."),
  skills: z.array(z.string()).min(1, "Add at least one skill."),
  titles: z.array(z.string()).min(1, "Add at least one job title."),
  yearsExperience: years,
  workHistory: z.array(z.object({ title: required("Enter the job title."), company: line, location: line, start: line, end: line, summary: bullets })),
  education: z.array(z.object({ institution: required("Enter the school or college."), degree: line, location: line, start: line, end: line, grade: line })),
  projects: z.array(z.object({ name: required("Enter the project name."), technologies: z.string().trim().max(400), description: bullets })),
})
export type ProfileFormValues = z.infer<typeof profileFormSchema>

const toNumber = (v: string) => (v === "" ? null : Number(v))
const toText = (v: number | null) => (v === null ? "" : String(v))
/** The API omits empty optional fields; form inputs need strings. */
const filled = <K extends string>(item: object, keys: readonly K[]) =>
  Object.fromEntries(keys.map((k) => [k, (item as Record<string, string | undefined>)[k] ?? ""])) as Record<K, string>
const compact = <T extends object>(item: T) => Object.fromEntries(Object.entries(item).filter(([, v]) => v !== "")) as T

export const toProfileForm = (p: ProfileInput | null): ProfileFormValues => ({
  headline: p?.headline ?? "",
  topSkills: p?.topSkills ?? [],
  summary: p?.summary ?? "",
  skills: p?.skills ?? [],
  titles: p?.titles ?? [],
  yearsExperience: toText(p?.yearsExperience ?? null),
  workHistory: (p?.workHistory ?? []).map((w) => filled(w, ["title", "company", "location", "start", "end", "summary"])),
  education: (p?.education ?? []).map((e) => filled(e, ["institution", "degree", "location", "start", "end", "grade"])),
  projects: (p?.projects ?? []).map((x) => filled(x, ["name", "technologies", "description"])),
})

export const toProfileInput = (v: ProfileFormValues): ProfileInput => ({
  headline: v.headline || null,
  topSkills: v.topSkills.filter((t) => v.skills.includes(t)),
  summary: v.summary || null,
  skills: v.skills,
  titles: v.titles,
  yearsExperience: toNumber(v.yearsExperience),
  workHistory: v.workHistory.map((w) => ({ ...compact(w), title: w.title, company: w.company })),
  education: v.education.map((e) => ({ ...compact(e), institution: e.institution, degree: e.degree })),
  projects: v.projects.map(compact),
})

export const MAX_TITLES = 3

export const preferencesFormSchema = z
  .object({
    titles: z.array(z.string()).min(1, "Add at least one job title to search for.").max(MAX_TITLES, "Use up to 3 titles. Remove one to continue."),
    skills: z.array(z.string()),
    minExperience: years,
    maxExperience: years,
    locations: z.array(z.string()).min(1, "Choose at least one city.").max(10, "Use up to 10 cities."),
    workModes: z.array(z.enum(["remote", "hybrid", "onsite"])),
    excludeWords: z.array(z.string()).max(30, "Use up to 30 words."),
    noticePeriod: z.enum(["", "immediate", "15", "30", "60", "90"]),
  })
  .refine((v) => !v.minExperience || !v.maxExperience || Number(v.minExperience) <= Number(v.maxExperience), {
    path: ["maxExperience"],
    message: "Must not be less than the minimum.",
  })
export type PreferencesFormValues = z.infer<typeof preferencesFormSchema>

export const toPreferencesForm = (p: Preferences): PreferencesFormValues => ({
  ...p,
  noticePeriod: p.noticePeriod ?? "",
  minExperience: toText(p.minExperience),
  maxExperience: toText(p.maxExperience),
})
export const toPreferencesInput = (v: PreferencesFormValues): Preferences => ({
  ...v,
  // Matching uses the profile's skills.
  skills: [],
  noticePeriod: v.noticePeriod || null,
  minExperience: toNumber(v.minExperience),
  maxExperience: toNumber(v.maxExperience),
})
