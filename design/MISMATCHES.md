# Design vs backend vs frontend brief

Reviewed 2026-12-04. **Decided 2026-12-04: follow every recommendation below.**

- A1-A4: **done** in the backend (`scoreFactors`, `/jobs/counts`, `meta.total`, `/jobs/facets`, description search).
- A5-A7, B, C: apply in the matching frontend phase, using the wording in the "Fix" column.

## A. The design shows data the backend doesn't provide

| # | Design | Backend today | Fix |
|---|---|---|---|
| A1 | Details panel: score breakdown (+38 skills, +20 title, -3 missing) | One-line reason only | **Backend**: return rule factors. They explain the basic rules, so for AI scores show only the reason |
| A2 | Job counts: sidebar, "24 saved", "Showing 24 jobs" | No totals | **Backend**: add counts |
| A3 | Filter options with counts (Kolkata 7), "Show 9 jobs" | No list of locations or sources, no counts | **Backend**: add facets |
| A4 | Search "title, company or skill" | Title and company only | **Backend**: also search the description |
| A5 | CV file name and size ("cv-2026.pdf, 412 KB") | Only the upload date is stored | **Design**: show "CV uploaded 18 Nov 2026" (file names often contain your name) |
| A6 | "3 attempts left" | Not returned | **Frontend**: count wrong tries locally (limit is 5). A page reload resets the number, not the real limit |
| A7 | "LinkedIn and Indeed didn't respond" | Only a failed flag; JSearch is one source | **Design**: "Couldn't fetch new jobs. Showing saved jobs." |

## B. Design text that would be untrue

| # | Design says | What really happens | Fix |
|---|---|---|---|
| B1 | "We'll delete cv-2026.pdf from our storage" | The file is never stored | "We'll remove the record of your CV upload. Your profile details stay." |
| B2 | "Job searches today 18/25" | The JSearch limit is monthly (default 200) | "Job searches this month 4/200" |
| B3 | "Job search limit reached for today... paused until tomorrow" | Paused until next month | Reword to "this month" |
| B4 | "Too many attempts... paused for 15 minutes" | No pause: you can request a new code (60 s wait, 5 per hour) | "Too many attempts. Request a new code." |
| B5 | "Changes apply on the next Refresh" | Saved jobs are re-scored at once; new searches on Refresh | "Saved jobs update now. Refresh to search again." |
| B6 | "Posted 2 days ago" on every job | JSearch often gives no date | "Found ..." from `firstSeenAt` when `postedAt` is null |
| B7 | "AI scores today 41/50" | The count also includes CV readings | "AI uses today" |

## C. Frontend brief vs design

| # | Brief | Design | Fix |
|---|---|---|---|
| C1 | Mobile menu in Sheet/Drawer | Bottom tab bar | **Decided: tab bar** |
| C2 | Accordion for work history | Flat, always-open rows | Design |
| C3 | shadcn `Form` / `FormLabel` | `Field` / `FieldLabel` | `Field` with React Hook Form (check current shadcn docs) |
| C4 | One consent checkbox | Two (details removed; AI training) | Design |
| C5 | "Load more" or infinite scroll | Neither is drawn | Add a "Load more" button |
| C6 | Refresh cooldown | No cooldown state drawn | Disabled button, "Refresh in 12:40" |

## D. States the design doesn't draw

- Session expired (proposal: go to login with a short message).
- Page not found and unexpected error.
- Rate limited ("Try again in N minutes") and email could not be sent.
- AI unavailable during CV upload (different from an unreadable CV).
- Dark mode screens (colours are defined, no screens).
- Mobile versions of sign-in, onboarding, Applied, Dismissed and Profile.

## E. Inconsistencies inside the design files

- The README and some component notes use old colour names (`bg`, `surface`, `accent` = emerald). `tokens.json` and `shadcn.md` use shadcn names, where emerald is `brand`. **Follow tokens.json.**
- `Phone.dc.html` loads IBM Plex; the system says Geist. **Use Geist.**
- `shadcn/components/job-card.tsx` has its own `Job` type ("Office", `links`, `postedLabel`). The API uses `onsite`, `sources`, `postedAt`. **Adapt the component to the API.**
- JobCard notes define a duplicate as "within 14 days"; the backend has no time window.
- A profile `summary` exists in the API but no screen shows it. The frontend must send it back unchanged when saving.
- A "notice period" select is mentioned once; nothing else uses it. **Ignore.**

## Not covered by this review

- The clickable prototype was read as source (text and some logic), not run.
- Screen previews were rendered in light mode with a fallback font, so fine type spacing wasn't checked.
- `bundle.css` was only partly read; exact sizes get checked phase by phase.
