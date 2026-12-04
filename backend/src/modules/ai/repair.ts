import type { z } from "zod";

type Issue = z.core.$ZodIssue;

/**
 * The model doesn't see our size limits (Gemini rejects schemas that carry them), so a reply can be
 * slightly too long somewhere. Trim that, and drop nulls, rather than throw the whole answer away.
 * Anything else wrong still fails validation.
 */
export function repair<T extends z.ZodType>(schema: T, raw: unknown) {
  let parsed = schema.safeParse(raw);
  // Trimming can reveal the next problem, so a few rounds.
  for (let round = 0; round < 3 && !parsed.success; round++) {
    let changed = false;
    // Deepest first, so removing from a parent doesn't move the paths below it.
    for (const issue of [...parsed.error.issues].sort((a, b) => b.path.length - a.path.length)) {
      if (fix(raw, issue)) changed = true;
    }
    if (!changed) break;
    parsed = schema.safeParse(raw);
  }
  return parsed;
}

function fix(root: unknown, issue: Issue) {
  const key = issue.path.at(-1) as string | number | undefined;
  let parent = root as Record<string | number, unknown>;
  for (const step of issue.path.slice(0, -1)) parent = parent?.[step as string] as Record<string | number, unknown>;
  if (key === undefined || !parent || typeof parent !== "object") return false;
  const value = parent[key];

  if (issue.code === "too_big" && (typeof value === "string" || Array.isArray(value))) {
    parent[key] = value.slice(0, Number(issue.maximum));
    return true;
  }
  // A null where the field may simply be left out.
  if (issue.code === "invalid_type" && value === null && !Array.isArray(parent)) {
    delete parent[key];
    return true;
  }
  return false;
}

/** Field paths and error codes only: never the values, which come from the person's CV. */
export const issueSummary = (issues: Issue[]) => issues.slice(0, 5).map((i) => `${i.path.join(".") || "(root)"}: ${i.code}`);
