Job Tracker (working name) shows a job seeker matching openings from the sources the app can reach, in one list, after they upload a CV once. People apply on the external sites; this app never applies for them. The look is quiet and premium: cool neutrals carry 90% of the interface, near-black primary buttons, one emerald accent kept for matching and focus, Geist type with tight tracking, soft layered depth and short motion. Every meaning is stated in words as well as colour.

## Content fundamentals

- Speak to the user as "you"; the app is "we" ("We sent a 6-digit code to you@example.in").
- Sentence case everywhere: titles, buttons, labels, badges. No exclamation marks, no emoji.
- Buttons start with a verb and say exactly what happens: "Send code", "Mark as applied", "Delete CV", "Show 9 jobs".
- Say what happened, what still works, and what to do next, in that order: "Couldn't fetch new jobs. LinkedIn and Indeed didn't respond. Showing jobs saved at 9:52 PM." + "Try again".
- Limits are facts, not warnings of doom: "AI scoring limit reached for today. New jobs show a Basic score from keyword matching."
- Anything the AI produced is labelled as AI ("AI score", "AI is reading your CV…") and paired with "AI can make mistakes" where the user acts on it.
- Privacy copy is specific about what may happen: "Text sent to it may be used to train its models", never "may be processed".
- Dates: "28 Nov 2026" for records, "Posted 2 days ago" for freshness, "Updated today, 9:52 PM" for refresh time. Times in 12-hour format with AM/PM.
- Sources and companies are plain text ("Naukri", "Company site"), never logos.
- Sample data in designs uses invented companies (Brightloop Labs, Kestrel Finserv, Tidewater Analytics, Saffron Grid, Orbitlane Software) and Indian locations (Kolkata, Bengaluru, Remote India).

## Visual foundations

### Colour

- Two themes, `light` (first) and `dark`. Every colour token has a value in both; follow the system theme and offer a toggle in Profile.
- Ground: `bg` for the page, `surface` for cards, sidebar, panels and inputs, `surface-sunken` for wells (drop zone, skeletons, hover rows).
- Text: `ink` for primary text, `ink-muted` for secondary text. Both meet 4.5:1 on `bg`, `surface` and `surface-sunken` in both themes.
- Primary buttons and the brand tile use `primary` (ink-black in light, near-white in dark) with `on-primary` text, so the main action is the strongest shape on screen without spending colour.
- **One accent**, `accent` (emerald). Use it only where it means "match" or "you are here": score rings, matched-skill chips, the current nav icon, checked boxes, progress, links and the focus ring. Never decorative, never large fills. Text on it uses `on-accent`; tinted areas use `accent-soft` with `accent-ink` text.
- The sign-in brand panel uses `showcase` with `on-showcase` and `showcase-muted` text in both themes.
- Status colours are for states only: `warning-soft`/`warning-ink` for limits and "Possible duplicate"; `danger`, `danger-soft`, `danger-ink` for failures, invalid fields and destructive buttons; `info-soft`/`info-ink` for offline, privacy and the AI disclaimer.
- The toast is the one inverted surface: `inverse` with `on-inverse` text and `inverse-action` for Undo.
- Inputs, buttons and cards are bordered with soft `line` plus `shadow-xs`; on hover the border steps up to `line-strong`. Checkboxes and dashed missing-skill chips use `line-strong`, which meets 3:1. Score-ring tracks and meters use `ring-track`.

### Never colour alone

- Matched vs missing skills: check icon + filled chip vs minus icon + dashed outline, plus "Matched"/"Missing" labels.
- AI vs Basic score: emerald ring + "AI score" vs grey ring inside a dashed outline + "Basic score".
- Errors: red border **and** an icon and message. Limits: amber **and** an icon and a titled alert.
- Selected nav, tabs and segmented options: tinted fill **and** heavier weight or a check icon.
- No red/amber/green score bands. Missing skills are neutral, not red.

### Type

- One family, **Geist** (Google Fonts, 400/500/600/700), with **Geist Mono** (400/500) for numbers that should line up: scores, OTP digits, counts, timers, URLs and keyboard hints. No second display face.
- UI base is 14px (`body` 14/20), the size premium product UIs use. Inputs go to 16px on phones so iOS doesn't zoom.
- Scale: `hero` 34/40 on the sign-in brand panel, `display` 32/38 for onboarding titles, `page-title` 22/28 in the app top bar, `title` 18/26 for dialogs, `card-title` 15/22 for job titles, `heading` 14/20 for form sections, `body-large` 15/23 for intro paragraphs, `body-small` 13/20 for reasons and alerts, `meta` 12/16 for pills and timestamps, `overline` 11/14 uppercase with 0.08em tracking for section labels ("WHY THIS SCORE", "MATCHED").
- Headings are tracked tight (−0.01 to −0.035em); weights 400 for reading, 500 for labels and buttons, 600 for titles. No italics.

### Spacing, radius, elevation

- 4px base: `space-1` 4 … `space-12` 48. Cards pad 18×20; dialogs and form cards 24; desktop pages 32, mobile 16; cards stack 12 apart.
- Radii: `radius-sm` 6 for small buttons, chips and meta pills; `radius-md` 8 for buttons, inputs and company tiles; `radius-lg` 12 for alerts, toasts, menus and link rows; `radius-xl` 16 for job cards, form cards, dialogs and the drop zone; `radius-full` for badges, filter pills and meters.
- Depth is soft and layered: `shadow-xs` on controls, `shadow-card` on resting cards, `shadow-hover` when a card lifts 1px on hover or is selected, `shadow-pop` on anything floating. In dark mode the same tokens add a faint top highlight instead of a heavier shadow.
- Company tiles (`jt-avatar`) show two initials on `surface-sunken` with a hairline border; never fetch or draw real company logos.

### Focus and states

- Keyboard focus: `outline: 2px solid var(--focus)` with a 2px offset (1px on inputs). It meets 3:1 on every surface in both themes. Never remove it.
- Hover darkens fills (`accent-hover`) or adds `surface-sunken`. Disabled controls use `surface-sunken` with `ink-muted` text and say why.
- Loading inside a control: spinner icon + changed label + `aria-busy`. First page load: card skeletons.
- Motion is part of the finish, kept short: colour and border changes 150 ms ease-out; card hover lift 180 ms; menus and dialogs fade and rise 4px over 160-180 ms; toasts rise 8px; sheets slide 24px over 220 ms. Scrims blur the page 3px. With `prefers-reduced-motion`, all animation and transitions stop.

### Layout and responsiveness

- Desktop (≥ 768px, `breakpoint-md`): left sidebar (`sidebar-width`, on `bg` with the current item raised on `surface`) + content under a sticky, blurred top bar. On Jobs, the details panel (`panel-width`) sits to the right of the list; below 1100px (`breakpoint-lg`) it overlays the list with a scrim.
- Mobile (< 768px): bottom tab bar (Jobs, Applied, Dismissed, Profile), job details full screen, filters/sort and the link chooser in bottom sheets, "Did you apply?" as a sheet.
- Forms and lists without a panel max out at `content-max` (880px). Controls are `control-height` (36px; `jt-btn--lg` 44px for the one main action on sign-in); keep tap targets ≥ `touch-target` (44px) on touch.

## Iconography

- Outline icons on a 24px grid, 1.6 stroke, round caps and joins, drawn in `currentColor` and shown at 18px (15px in small buttons, 13px in meta pills). The previews inline them; in production use the matching Lucide icons (ISC licence): briefcase, circle-check, archive-x, user, log-out, search, rotate-cw, external-link, map-pin, laptop, globe, calendar, clock, upload, file, file-x, triangle-alert, info, wifi-off, copy, undo-2, trash-2, pencil, shield, eye-off, gauge, sparkles (AI only), list (Basic score), lock, chevron-down, chevron-left, x, check, minus, plus.
- Icons always sit beside a text label, except icon-only buttons, which carry an `aria-label`.
- The app has no logo yet: the name is set in type beside a briefcase icon on a `primary` tile (`jt-brand`).

## Using this system

- Load `tokens.css`, then `components/bundle.css` (which imports Geist and Geist Mono from Google Fonts). Components are CSS classes prefixed `jt-`; each component's guidelines and preview show the markup.
- Set `data-theme="light"` or `"dark"` on `<html>`.
- Screens are in the **Screens** group: every screen from the brief on desktop, the key ones on mobile, and a State gallery. `screens.md` lists the behaviour rules.
- External links always open in a new tab (`target="_blank" rel="noopener"`) with the external-link icon and hidden "(opens in a new tab)" text.
