# JobCard

One job in the Jobs list: company tile (two initials), title, company, location, work mode, source, posted date, match score, a one-line reason, matched and missing skills, and the three actions.

- **shadcn/ui:** `Card` (`rounded-xl shadow-sm hover:shadow-md hover:-translate-y-px transition`) with `CardHeader` / `CardAction` (score ring) / `CardContent` / `CardFooter`; see `shadcn/components/job-card.tsx`.
- Provide: the job (title, company, location, work mode, source, posted date, links), the score `{value, kind}`, `reason` (one sentence, under 140 characters), `matched` and `missing` skills, `isDuplicate`, `isSelected`.
- Actions, in this order: **Open job** (primary; split into a LinkChooser when there are several links), **Mark as applied** (secondary), **Dismiss** (quiet, right-aligned).
- Clicking the title or empty card area opens the JobDetail panel (desktop) or the full-screen detail (mobile). Buttons inside the card do not open it.
- Resting: `shadow-card`. Hover lifts 1px to `shadow-hover`. Selected (its details are open): emerald border plus 1px emerald ring.
- Layout: company tile, then title / company · posted date / badges / meta pills, with the score ring on the right; reason, skills and the action row below.
- "Possible duplicate" badge when another listing has the same title and company within 14 days; the detail panel says which.
- Meta items each have an icon and plain text; source is plain text ("Naukri"), never a logo.
- On mobile the card stacks the score under the title and the actions wrap; keep all three.
