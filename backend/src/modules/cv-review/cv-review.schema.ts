import { z } from "zod";

export const PRIORITIES = ["high", "medium", "low"] as const;
export const CATEGORIES = ["Impact", "Wording", "Missing section", "Summary", "Skills", "Length", "Formatting"] as const;

export const itemSchema = z.object({
  id: z.string(),
  priority: z.enum(PRIORITIES),
  category: z.enum(CATEGORIES),
  /** "basic" items are rules checked in code, without AI. */
  source: z.enum(["ai", "basic"]),
  title: z.string(),
  /** A line copied from the CV, or null when the problem is something absent. */
  quote: z.string().nullable(),
  where: z.string().nullable(),
  why: z.string(),
  /** Unknown facts appear as [placeholders]. */
  rewrite: z.string(),
  done: z.boolean(),
});

export const reviewSchema = z.object({
  /** "basic" when AI was unavailable: no summary and rule checks only. */
  kind: z.enum(["ai", "basic"]),
  reviewedAt: z.string(),
  summary: z.string().nullable(),
  good: z.array(z.string()),
  items: z.array(itemSchema),
  /** Skills asked for by matched jobs that the CV text didn't mention when it was reviewed. */
  skills: z.array(z.object({ label: z.string(), count: z.number() })),
});

export type ReviewItem = z.infer<typeof itemSchema>;
export type ReviewDto = z.infer<typeof reviewSchema>;
export type ReviewData = Omit<ReviewDto, "reviewedAt">;

export const reviewResponseSchema = z.object({ review: reviewSchema.nullable() });
export const markDoneSchema = z.object({ done: z.boolean() });
export const itemIdSchema = z.object({ id: z.string().max(20) });
export const consentSchema = z.object({ consent: z.literal("true", { error: "Agree to how your CV is handled first" }) });

/** What the AI is asked to return. Lengths are enforced here, not sent to the model. */
export const aiReviewSchema = z.object({
  summary: z.string().max(900),
  good: z.array(z.string().max(240)).max(5),
  items: z
    .array(
      z.object({
        priority: z.enum(PRIORITIES),
        category: z.enum(CATEGORIES),
        title: z.string().max(160),
        quote: z.string().max(600),
        where: z.string().max(120),
        why: z.string().max(500),
        rewrite: z.string().max(900),
      }),
    )
    .max(15),
});
