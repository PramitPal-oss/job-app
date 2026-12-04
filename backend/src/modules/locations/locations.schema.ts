import { z } from "zod";

export const citySearchSchema = z.object({ q: z.string().trim().max(60).default("") });
export const cityListSchema = z.object({ country: z.literal("IN"), cities: z.array(z.object({ name: z.string(), state: z.string() })) });
