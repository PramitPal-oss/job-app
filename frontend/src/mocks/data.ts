import type { CvReview, Job, Preferences, Profile } from "@/lib/api/types"

// Invented companies and .invalid links.
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

function job(n: number, over: Partial<Job> & Pick<Job, "title" | "company">): Job {
  const value = over.score?.value ?? 60
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    location: "Kolkata",
    workMode: "hybrid",
    postedAt: ago(n),
    firstSeenAt: ago(n),
    description: `${over.company} builds reporting tools for lenders.\n\n- Build TypeScript services and REST APIs\n- Ship React screens\n\n2-4 years of experience.`,
    score: { value, kind: "ai", reason: "Strong TypeScript and React match." },
    matchedSkills: ["TypeScript", "React", "Node.js"],
    missingSkills: ["Kubernetes"],
    scoreFactors: [],
    sources: [{ platform: "Naukri", url: `https://jobs.example.invalid/${n}` }],
    ...over,
  }
}

export const sampleJobs = (): Job[] => [
  job(1, {
    title: "Full Stack Developer",
    company: "Brightloop Labs",
    score: { value: 86, kind: "ai", reason: "Strong TypeScript and React match, and the API work fits your last role." },
    sources: [
      { platform: "Naukri", url: "https://jobs.example.invalid/1" },
      { platform: "Company site", url: "https://careers.example.invalid/1" },
    ],
  }),
  job(2, { title: "Senior Frontend Engineer", company: "Kestrel Finserv", location: "Remote India", workMode: "remote", score: { value: 81, kind: "ai", reason: "Fintech experience matches. Asks for 4+ years; you have 3." }, sources: [{ platform: "LinkedIn", url: "https://jobs.example.invalid/2" }] }),
  job(3, { title: "Full Stack Developer", company: "Tidewater Analytics", location: "Bengaluru", workMode: "onsite", postedAt: null, possibleDuplicateOf: "00000000-0000-4000-8000-000000000001", score: { value: 74, kind: "ai", reason: "Good React overlap. Office-only." } }),
  job(4, {
    title: "Software Engineer II",
    company: "Orbitlane Software",
    location: "Bengaluru",
    score: { value: 58, kind: "basic", reason: "4 of 7 listed skills found in your profile." },
    scoreFactors: [
      { label: "Skills: 4 of 7 listed skills in your profile", points: 20, max: 35 },
      { label: "Job title is partly like yours", points: 15, max: 30 },
      { label: "Experience: asks 2-4 years, you have 3", points: 15, max: 15 },
      { label: "Location is outside your preferences", points: 0, max: 10 },
      { label: "Work mode matches", points: 8, max: 10 },
    ],
    sources: [{ platform: "Glassdoor", url: "https://jobs.example.invalid/4" }],
  }),
]

export const sampleProfile: Profile = {
  headline: "Software Engineer",
  topSkills: ["TypeScript"],
  skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
  yearsExperience: 3,
  titles: ["Full Stack Developer"],
  workHistory: [{ company: "Riverbend Enterprise Risk and Compliance Systems Private Limited", title: "Software Engineer", start: "Jun 2023", end: "Present", summary: "Built React dashboards.\nCut load time by 40%.\nAdded role based access.\nMentored two developers." }],
  education: [{ institution: "Example Institute of Technology", degree: "B.Tech in Computer Science", end: "2019", grade: "8.1/10" }],
  projects: [{ name: "Todo Platform", technologies: "React, Node.js", description: "Built the API.\nContainerised with Docker." }],
  summary: "Full stack developer with 3 years of experience.",
  source: "ai",
  confirmedAt: new Date().toISOString(),
  profileVersion: 1,
  cvUploadedAt: new Date().toISOString(),
}

export const samplePreferences: Preferences = {
  titles: ["Full Stack Developer"],
  skills: ["TypeScript", "React", "Node.js"],
  minExperience: 1,
  maxExperience: 5,
  locations: ["Kolkata", "Remote India"],
  workModes: ["remote", "hybrid"],
  excludeWords: ["Intern"],
  noticePeriod: "30",
}

export const sampleReview = (): CvReview => ({
  kind: "ai",
  reviewedAt: new Date().toISOString(),
  summary: "Your CV shows full-stack work clearly. The biggest gain is adding results to your bullet points.",
  good: ["Role titles and dates are in order.", "Your skills fit the roles you search for."],
  items: [
    { id: "i1", priority: "high", category: "Impact", source: "basic", title: "6 of 9 bullet points have no numbers", quote: "Built reusable React components for the risk dashboard.", where: null, why: "Numbers show the size of your work.", rewrite: "Built reusable React components for the risk dashboard, [the result].", done: false },
    { id: "i2", priority: "medium", category: "Wording", source: "ai", title: "A vague verb hides what you did", quote: "Worked on the messaging module.", where: "Experience · Harbourline", why: "A specific verb shows your part.", rewrite: "Built the messaging module, used by [X] client teams.", done: false },
  ],
  skills: [{ label: "AWS", count: 6 }, { label: "Python", count: 3 }],
})
