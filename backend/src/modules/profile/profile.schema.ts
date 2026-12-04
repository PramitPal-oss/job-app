import { z } from "zod";
import { list, text } from "../../common/validation/fields";

const workItem = z.object({
  company: z.string().trim().max(120).default(""),
  title: text(120),
  start: z.string().trim().max(40).optional(),
  end: z.string().trim().max(40).optional(),
  summary: z.string().trim().max(1000).optional(),
});

export const profileInputSchema = z.object({
  skills: list(100, 60),
  yearsExperience: z.number().min(0).max(60).nullable(),
  titles: list(20),
  workHistory: z.array(workItem).max(30),
  summary: z.string().trim().max(2000).nullable(),
});

/** What we ask Gemini for. Plain types only, so it converts cleanly to JSON Schema. */
export const aiProfileSchema = z.object({
  skills: z.array(z.string().max(60)).max(100),
  yearsExperience: z.number().min(0).max(60).nullable(),
  titles: z.array(z.string().max(80)).max(20),
  workHistory: z
    .array(
      z.object({
        company: z.string().max(120),
        title: z.string().max(120),
        start: z.string().max(40).optional(),
        end: z.string().max(40).optional(),
        summary: z.string().max(1000).optional(),
      }),
    )
    .max(30),
  summary: z.string().max(2000).nullable(),
});
