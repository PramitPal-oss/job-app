import { z } from "zod";

export const titleQuerySchema = z.object({ q: z.string().trim().max(60).default("") });
export const titleListSchema = z.object({ titles: z.array(z.object({ title: z.string(), count: z.number() })) });

export const aiTitleListSchema = z.object({ titles: z.array(z.string()), cached: z.boolean() });
export const marketSkillsSchema = z.object({ basedOn: z.number(), skills: z.array(z.object({ skill: z.string(), count: z.number() })) });
