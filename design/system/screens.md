# Screens and behaviour

## Flow

1. **Email login** → 2. **OTP check** → (first time) 3. **CV upload** → 4. **Review profile** → 5. **Job preferences** → 6. **Jobs**.
Returning users go from OTP straight to Jobs. "Fill in manually" on CV upload skips to an empty Review profile.

## Navigation (after login)

| Desktop sidebar | Mobile tab bar |
| --- | --- |
| Jobs · Applied · Dismissed · Profile & Preferences · Log out | Jobs · Applied · Dismissed · Profile (Log out is at the bottom of Profile) |

## Moving jobs between lists

| Action | Where | Result | Toast |
| --- | --- | --- | --- |
| Mark as applied | Card, details | Job → Applied, dated today | "Moved to Applied" + Undo |
| Yes, I applied | "Did you apply?" | Job → Applied, dated today | "Moved to Applied" + Undo |
| Not yet | "Did you apply?" | Stays in Jobs | none |
| Dismiss | Card, details | Job → Dismissed | "Dismissed "<title>"" + Undo |
| Not interested | "Did you apply?" | Job → Dismissed | "Dismissed "<title>"" + Undo |
| Undo | Toast, Applied row, Dismissed row | Job → Jobs | "Moved back to Jobs" |

- "Did you apply?" appears when the app tab becomes visible again after the user clicked Open job (once per job per session).
- Every external link opens in a new tab. When a job has several links, Open job becomes a split button; the menu (a sheet on mobile) lists each source with its URL so the user sees where it goes.
- Dismissed jobs are excluded from future searches; a "Possible duplicate" job stays visible but is labelled, and the details say which listing it duplicates.

## Jobs screen

- Toolbar: search; filters for location, work mode, source and posted date; sort (Best match, Newest); Refresh; "Updated today, 9:52 PM"; daily counters for job searches and AI scores.
- Card: title, company, location, work mode, source, posted date, score (AI or Basic, always labelled), one-sentence reason, matched and missing skills, Open job / Mark as applied / Dismiss.
- Details: side panel on desktop, full screen on mobile; description, score explanation, all skills, source links, same actions.

## States

| State | Treatment |
| --- | --- |
| Loading (first time) | 3-4 card skeletons, list `aria-busy` |
| Refreshing | Refresh button spinner + "Refreshing…"; current list stays |
| No jobs yet | Empty state + "Find jobs" |
| No filter results | Active filter chips stay visible + empty state + "Clear filters" |
| Fetch failed | Danger alert with "Try again" above the saved jobs (empty state only if nothing is saved) |
| Offline | Info alert; saved jobs shown; Refresh and Open job disabled |
| CV could not be read | Danger empty state on the upload screen: "Upload another file" / "Fill in manually" |
| AI limit reached | Warning alert; new jobs get a Basic score; AI counter turns warning |
| Job search limit reached | Warning alert; Refresh disabled; saved jobs and search still work |
| Success | Toast with Undo, 8 s, pauses on hover/focus |
| Delete CV / delete details | Confirm dialog naming what goes and what stays |

## Not included

Auto-apply, signing in to job platforms, reading emails, a browser extension, payments and an admin panel.
