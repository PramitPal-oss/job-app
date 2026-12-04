import { z } from "zod";

export const text = (max: number) => z.string().trim().min(1).max(max);

/** Trimmed, de-duplicated (case-insensitive) list. */
export const list = (maxItems: number, maxLength = 80) =>
  z
    .array(text(maxLength))
    .max(maxItems)
    .transform((items) => [...new Map(items.map((i) => [i.toLowerCase(), i])).values()]);
