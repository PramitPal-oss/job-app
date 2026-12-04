import { z } from "zod";
import { jobSchema } from "../jobs/jobs.schema";

const counted = z.array(z.object({ label: z.string(), count: z.number() }));

export const dashboardSchema = z.object({
  /** Oldest first; the last one is the current week. Weeks start on Monday, Indian time. */
  weeks: z.array(z.object({ start: z.string(), found: z.number(), applied: z.number() })),
  /** True while no job was found before this week. */
  firstWeek: z.boolean(),
  totalJobs: z.number(),
  aiScored: z.number(),
  /** averagePreviously covers jobs found before this week; null when there were none. */
  average: z.number().nullable(),
  averagePreviously: z.number().nullable(),
  appliedTotal: z.number(),
  strong: z.object({ minScore: z.number(), count: z.number(), top: z.array(jobSchema) }),
  spread: z.object({ below50: z.number(), from50: z.number(), from75: z.number() }),
  /** Skills AI-scored jobs ask for that the profile doesn't list (mentioned by 2 or more). */
  missingSkills: counted,
  cities: counted,
  sources: counted,
  searches: z.object({ used: z.number(), limit: z.number(), resetsOn: z.string() }),
});

export type DashboardDto = z.infer<typeof dashboardSchema>;
