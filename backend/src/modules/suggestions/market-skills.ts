import { canonicalSkill } from "../jobs/scoring";

export type MarketSkill = { skill: string; count: number };

/** The AI sometimes returns whole requirements ("4+ years of backend experience"); keep skill-like items. */
const looksLikeSkill = (value: string) => value.length <= 30 && value.split(/\s+/).length <= 3 && !/\byears?\b|experience|knowledge|degree/i.test(value);

/**
 * Skills that scored jobs ask for and the person doesn't list, counted once per job.
 * One-off mentions are dropped.
 */
export function marketSkills(jobs: string[][], own: string[], limit = 8): MarketSkill[] {
  const mine = new Set(own.map(canonicalSkill));
  const found = new Map<string, MarketSkill>();
  for (const missing of jobs) {
    const seen = new Set<string>();
    for (const raw of missing) {
      const skill = raw.trim();
      const key = canonicalSkill(skill);
      if (!skill || mine.has(key) || seen.has(key) || !looksLikeSkill(skill)) continue;
      seen.add(key);
      const entry = found.get(key) ?? { skill, count: 0 };
      entry.count += 1;
      found.set(key, entry);
    }
  }
  return [...found.values()].filter((s) => s.count >= 2).sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill)).slice(0, limit);
}
