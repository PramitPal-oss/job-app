# JobDetail

The full view of one job: description, score explanation, matched and missing skills, source links and the same three actions.

- **shadcn/ui:** desktop: a sticky right column; below 1100px a `Sheet side="right" className="sm:max-w-[480px]"`; on phones a full-screen route or `Drawer`. Sections are separated with `Separator`.
- Desktop: a 480px side panel (`--panel-width`) to the right of the list; the list stays scrollable. Close with the X button or Esc; focus returns to the card.
- Mobile: full screen (`jt-panel--full`) with a back button in the top bar; actions stick to the bottom.
- Sections in order: Why this score (list of factors with points), Skills (all matched and missing), About the role (description as posted, trimmed of tracking text), Where it's listed (one row per link with source and URL), Possible duplicate note when relevant.
- The score explanation must say whether it came from AI or the basic method, and for AI scores repeat "AI can make mistakes".
