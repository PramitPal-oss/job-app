import { z } from "zod";
import { list } from "../../common/validation/fields";

/** Each title costs a search per city, so a few good ones work best. */
export const MAX_TITLES = 3;

const years = z.number().int().min(0).max(60).nullable();

export const preferencesSchema = z
  .object({
    titles: list(MAX_TITLES),
    /** Unused by scoring (the profile's skills are matched); accepted for older clients. */
    skills: list(100, 60).default([]),
    noticePeriod: z.enum(["immediate", "15", "30", "60", "90"]).nullable().optional(),
    minExperience: years,
    maxExperience: years,
    locations: list(10).refine((l) => l.length > 0, "choose at least one city"),
    workModes: z.array(z.enum(["remote", "hybrid", "onsite"])).max(3),
    excludeWords: list(30, 40),
  })
  .refine((p) => p.minExperience === null || p.maxExperience === null || p.minExperience <= p.maxExperience, {
    message: "must not be less than minExperience",
    path: ["maxExperience"],
  });
