import { z } from "zod";
import { list, text } from "../../common/validation/fields";

const short = z.string().trim().max(160).optional();
/** One bullet point per line. */
const bullets = z.string().trim().max(6000).optional();

const workItem = z.object({
  company: z.string().trim().max(160).default(""),
  title: text(160),
  location: short,
  start: short,
  end: short,
  summary: bullets,
});

const educationItem = z.object({
  institution: text(200),
  degree: z.string().trim().max(200).default(""),
  location: short,
  start: short,
  end: short,
  grade: short,
});

const projectItem = z.object({ name: text(200), technologies: z.string().trim().max(400).optional(), description: bullets });

export const MAX_TOP_SKILLS = 5;

export const profileInputSchema = z.object({
  // Optional: leaving these out keeps what is stored.
  headline: z.string().trim().max(120).nullable().optional(),
  topSkills: list(MAX_TOP_SKILLS, 60).optional(),
  skills: list(100, 60),
  yearsExperience: z.number().min(0).max(60).nullable(),
  titles: list(20),
  workHistory: z.array(workItem).max(30),
  education: z.array(educationItem).max(15).default([]),
  projects: z.array(projectItem).max(20).default([]),
  summary: z.string().trim().max(2000).nullable(),
});

// What we ask Gemini for. Plain types only, so it converts cleanly to JSON Schema.
// Bullets are an array here so the model keeps them separate and complete.
const aiText = z.string().max(160).optional();
const aiBullets = z.array(z.string().max(1000)).max(25);

export const aiProfileSchema = z.object({
  skills: z.array(z.string().max(60)).max(100),
  yearsExperience: z.number().min(0).max(60).nullable(),
  titles: z.array(z.string().max(80)).max(20),
  workHistory: z.array(z.object({ company: z.string().max(160), title: z.string().max(160), location: aiText, start: aiText, end: aiText, bullets: aiBullets })).max(30),
  education: z.array(z.object({ institution: z.string().max(200), degree: z.string().max(200), location: aiText, start: aiText, end: aiText, grade: aiText })).max(15),
  projects: z.array(z.object({ name: z.string().max(200), technologies: z.string().max(400).optional(), bullets: aiBullets })).max(20),
  summary: z.string().max(2000),
});

/** AI output in the shape we store. */
export function fromAiProfile(ai: z.output<typeof aiProfileSchema>) {
  const join = (lines: string[]) => lines.map((l) => l.replace(/^[\s•▪◦●*-]+/, "").trim()).filter(Boolean).join("\n").slice(0, 6000);
  return profileInputSchema.parse({
    ...ai,
    // An entry without its name is unusable; drop it rather than fail the whole upload.
    workHistory: ai.workHistory.filter((w) => w.title.trim()).map(({ bullets, ...w }) => ({ ...w, summary: join(bullets) })),
    education: ai.education.filter((e) => e.institution.trim()),
    projects: ai.projects.filter((p) => p.name.trim()).map(({ bullets, ...p }) => ({ ...p, description: join(bullets) })),
  });
}
