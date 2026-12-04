import { z } from "zod";

/** Accepts ?x=a&x=b and ?x=a,b */
const many = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => [v ?? []].flat().flatMap((s) => s.split(",")).map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 20));

export const POSTED_WITHIN_DAYS = { "24h": 1, "3d": 3, "7d": 7, "30d": 30 } as const;

export const listJobsSchema = z.object({
  search: z.string().trim().max(100).optional(),
  location: many,
  workMode: many.pipe(z.array(z.enum(["remote", "hybrid", "onsite"]))),
  source: many,
  postedWithin: z.enum(["24h", "3d", "7d", "30d"]).optional(),
  sort: z.enum(["best", "newest"]).default("best"),
  cursor: z.string().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const jobIdSchema = z.object({ id: z.uuid() });

export const cursorSchema = z.object({
  sort: z.enum(["best", "newest"]),
  value: z.union([z.number().int(), z.string().regex(/^\d{4}-\d{2}-\d{2} [\d:.]+\+\d{2}(:\d{2})?$/)]),
  id: z.uuid(),
});

export const jobSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  company: z.string(),
  location: z.string().nullable(),
  workMode: z.enum(["remote", "hybrid", "onsite"]).nullable(),
  postedAt: z.string().nullable(),
  description: z.string(),
  score: z.object({ value: z.number(), kind: z.enum(["ai", "basic"]), reason: z.string() }).nullable(),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  possibleDuplicateOf: z.uuid().optional(),
  sources: z.array(z.object({ platform: z.string(), url: z.string() })),
});

export type JobDto = z.infer<typeof jobSchema>;

const usage = z.object({ used: z.number(), limit: z.number() });

export const jobListSchema = z.object({
  items: z.array(jobSchema),
  nextCursor: z.string().nullable(),
  meta: z.object({
    lastUpdatedAt: z.string().nullable(),
    usage,
    aiUsage: usage,
    aiLimitReached: z.boolean(),
    lastFetchFailed: z.boolean(),
  }),
});

export const trackedListSchema = z.object({ items: z.array(jobSchema.extend({ markedAt: z.string() })) });
