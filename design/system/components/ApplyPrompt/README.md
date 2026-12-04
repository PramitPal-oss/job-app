# ApplyPrompt

The "Did you apply?" dialog, shown when the user returns to the app tab after opening a job link.

- **shadcn/ui:** `AlertDialog` with `AlertDialogHeader` and `AlertDialogFooter`; on phones `Drawer`. Buttons: ghost "Not interested", outline "Not yet", default "Yes, I applied".
- Trigger: the page becomes visible again after an "Open job" click, at most once per job per session.
- Provide: the job (title, company, location, source).
- Actions: **Yes, I applied** (primary) moves the job to Applied with today's date; **Not yet** closes and keeps it in Jobs; **Not interested** moves it to Dismissed. Esc and the scrim = Not yet.
- After Yes or Not interested, show a Toast with Undo.
- Focus starts on "Yes, I applied"; focus is trapped in the dialog and returns to the card afterwards.
- Mobile: buttons stack full width, primary on top.
