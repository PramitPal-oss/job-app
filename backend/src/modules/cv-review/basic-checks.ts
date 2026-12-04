import type { ReviewItem } from "./cv-review.schema";

type Check = Omit<ReviewItem, "id" | "source" | "done">;

const BULLET = /^\s*([•▪‣●○◦■►➢*–—-])\s+/;
const SECTIONS = {
  summary: /^(professional |career )?(summary|profile|objective|about( me)?)\b/i,
  experience: /^(work |professional )?(experience|employment|work history)\b/i,
  education: /^(education|academics?|qualifications?)\b/i,
  skills: /^((technical |key |core )?skills|technologies|tech stack|competencies)\b/i,
};
const isHeading = (line: string) => line.length <= 40 && Object.values(SECTIONS).some((s) => s.test(line));

/** Joins wrapped lines back onto their bullet. A bullet ends at the next one, a blank line or a heading. */
export function bulletsOf(text: string) {
  const bullets: { mark: string; text: string }[] = [];
  let open = false;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const match = BULLET.exec(line);
    if (match) {
      bullets.push({ mark: match[1]!, text: line.slice(match[0].length).trim() });
      open = true;
    } else if (open && line && /^[a-z(]/.test(line) && !isHeading(line)) {
      bullets.at(-1)!.text += ` ${line}`;
    } else open = false;
  }
  return bullets.filter((b) => b.text);
}

const clip = (value: string) => (value.length > 300 ? `${value.slice(0, 297)}...` : value);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Rules that need no AI: length, missing sections, bullets and date formats. */
export function basicChecks(text: string): Check[] {
  const checks: Check[] = [];
  const add = (check: Partial<Check> & Pick<Check, "priority" | "category" | "title" | "why" | "rewrite">) =>
    checks.push({ quote: null, where: null, ...check });
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const has = (pattern: RegExp) => lines.some((l) => l.length <= 60 && pattern.test(l.replace(/^[^A-Za-z]+/, "")));

  if (!has(SECTIONS.summary)) {
    add({ priority: "high", category: "Missing section", title: "There is no summary heading near the top", why: "The first few lines are often all that gets read. A short summary says who you are before the details.", rewrite: "Summary\n[Your role] with [X] years of experience in [main skills]. Delivered [your biggest piece of work] for [who used it]." });
  }
  for (const [key, name] of [["experience", "Experience"], ["education", "Education"], ["skills", "Skills"]] as const) {
    if (!has(SECTIONS[key])) {
      add({ priority: "high", category: "Missing section", title: `We couldn't find a ${name} heading`, why: "Readers and screening software look for standard headings.", rewrite: `Add a heading called "${name}" above that part of your CV.` });
    }
  }

  const bullets = bulletsOf(text);
  const plain = bullets.filter((b) => !/\d/.test(b.text));
  if (bullets.length >= 3 && plain.length / bullets.length > 0.5) {
    add({ priority: "high", category: "Impact", title: `${plain.length} of ${bullets.length} bullet points have no numbers`, quote: clip(plain[0]!.text), why: "Numbers let a reader see the size of your work in seconds.", rewrite: `${plain[0]!.text.replace(/[.;]+$/, "")}, [the result: how many, how much faster, or who used it].` });
  }
  const long = bullets.filter((b) => b.text.length > 200);
  if (long.length) {
    add({ priority: "medium", category: "Length", title: `${plural(long.length, "bullet point")} ${long.length === 1 ? "runs" : "run"} longer than two lines`, quote: clip(long[0]!.text), why: "Long bullets get skimmed. One idea per bullet is easier to read.", rewrite: "Split it into two bullets: [what you built]. [what changed because of it]." });
  }
  const marks = [...new Set(bullets.map((b) => b.mark))];
  if (marks.length > 1) {
    add({ priority: "low", category: "Formatting", title: "Different bullet styles are mixed", quote: `${marks.join(" and ")} are both used as bullets`, why: "One bullet style throughout looks tidier.", rewrite: "Use • for every bullet." });
  }

  const named = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{4}\b/.exec(text);
  const numeric = /\b(?:0?[1-9]|1[0-2])\/(?:19|20)\d{2}\b/.exec(text);
  if (named && numeric) {
    add({ priority: "medium", category: "Formatting", title: "Dates use two different formats", quote: `${named[0]}   ·   ${numeric[0]}`, why: "Mixed formats make your timeline harder to follow.", rewrite: `Write every date like "${named[0]}".` });
  }

  const words = text.split(/\s+/).filter(Boolean).length;
  if (words > 1000) add({ priority: "medium", category: "Length", title: `Your CV is long (about ${words} words)`, why: "A reader spends little time on each CV. Two pages is usually enough.", rewrite: "Cut older or unrelated work to one line each." });
  else if (words < 200) add({ priority: "medium", category: "Length", title: `Your CV is very short (about ${words} words)`, why: "There may not be enough to show what you can do.", rewrite: "Add two or three bullets per role: [what you did] and [the result]." });

  return checks;
}
