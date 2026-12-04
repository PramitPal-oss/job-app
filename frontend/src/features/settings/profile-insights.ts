// Pure helpers for the profile page.
const GROUPS: [string, string[]][] = [
  ["Languages", ["typescript", "javascript", "sql", "html", "css", "scss", "sass", "python", "java", "c", "c++", "c#", "go", "golang", "rust", "php", "ruby", "kotlin", "swift", "scala", "dart", "r"]],
  ["Frontend", ["react", "next", "redux", "zustand", "angular", "vue", "svelte", "tailwind", "shadcn", "material", "mui", "mantine", "primeng", "bootstrap", "storybook", "vite", "webpack"]],
  ["Backend", ["node", "express", "nestjs", "rest", "graphql", "grpc", "typeorm", "prisma", "django", "flask", "fastapi", "spring", "laravel", "rails", ".net"]],
  ["Databases", ["postgresql", "postgres", "mysql", "mongodb", "redis", "firebase", "sqlite", "oracle", "elasticsearch", "dynamodb", "supabase"]],
  ["Testing", ["jest", "vitest", "cypress", "playwright", "selenium", "mocha", "react testing library", "testing library", "junit"]],
  ["DevOps & tools", ["docker", "kubernetes", "nginx", "github", "gitlab", "git", "linux", "postman", "jenkins", "terraform", "aws", "azure", "gcp", "ci/cd", "kafka", "rabbitmq"]],
]

/** "React.js", "JavaScript (ES6+)" and "HTML5" are recognised by their base name. */
function matches(skill: string, key: string) {
  const name = skill.toLowerCase().replace(/\([^)]*\)/g, "").replace(/\.js\b|js$/g, "").replace(/(?<=html|css)\d/g, "").trim()
  return name === key || name.startsWith(`${key} `) || name.startsWith(`${key}/`) || name.startsWith(`${key}-`)
}

export function groupSkills(skills: string[]) {
  const groups = new Map<string, string[]>()
  for (const skill of skills) {
    // Longer names first, so "React Testing Library" is Testing, not Frontend.
    const best = GROUPS.flatMap(([group, keys]) => keys.filter((k) => matches(skill, k)).map((k) => ({ group, length: k.length }))).sort((a, b) => b.length - a.length)[0]
    const group = best?.group ?? "Other"
    groups.set(group, [...(groups.get(group) ?? []), skill])
  }
  return [...GROUPS.map(([g]) => g), "Other"].flatMap((name) => (groups.has(name) ? [{ name, skills: groups.get(name)! }] : []))
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]

/** Months since year 0, for "Jun 2023" or "2023"; null if it can't be read. */
function monthIndex(text: string, now: Date) {
  if (/present|current|now/i.test(text)) return now.getFullYear() * 12 + now.getMonth()
  const year = /(19|20)\d{2}/.exec(text)?.[0]
  if (!year) return null
  const month = MONTHS.findIndex((m) => text.toLowerCase().includes(m))
  return Number(year) * 12 + Math.max(0, month)
}

export function monthsBetween(from: string, to: string, now = new Date()) {
  const a = monthIndex(from, now)
  const b = monthIndex(to, now)
  return a === null || b === null || b < a ? 0 : b - a + 1
}

export function duration(months: number) {
  if (months <= 0) return ""
  const years = Math.floor(months / 12)
  return [years && `${years} yr`, months % 12 && `${months % 12} mo`].filter(Boolean).join(" ")
}

type StrengthInput = { summary: string; topSkills: string[]; workHistory: { summary: string }[]; projects: unknown[]; education: unknown[] }

/** The formula from the design. */
export function profileStrength(p: StrengthInput) {
  const withHighlights = p.workHistory.filter((r) => r.summary.trim()).length
  let score = 50
  if (p.summary.trim().length >= 80) score += 10
  score += Math.min(5, p.topSkills.length) * 4
  if (p.workHistory.length) score += Math.round((10 * withHighlights) / p.workHistory.length)
  if (p.projects.length) score += 5
  if (p.education.length) score += 5
  const value = Math.min(100, score)
  return { value, level: value >= 90 ? "Excellent" : value >= 75 ? "Strong" : value >= 60 ? "Good" : "Needs work", rolesWithout: p.workHistory.length - withHighlights }
}

export function summaryChecks(summary: string, topSkills: string[]) {
  const words = summary.trim() ? summary.trim().split(/\s+/).length : 0
  const mentioned = topSkills.filter((s) => summary.toLowerCase().includes(s.toLowerCase())).length
  const outcome = /\d+(\.\d+)?\s*(%|x\b|ms\b|k\b|\+|users|clients|customers|lakh|crore|hours|days|faster|fewer)/i.test(summary)
  return [
    { ok: words >= 30 && words <= 90, label: words >= 30 && words <= 90 ? `Good length · ${words} words` : `${words < 30 ? "Too short" : "Too long"} · ${words} words` },
    { ok: mentioned >= 2, label: mentioned >= 2 ? `Mentions ${mentioned} top skills` : "Mention 2+ top skills" },
    { ok: outcome, label: outcome ? "Has a measurable outcome" : "Add one measurable outcome" },
  ]
}
