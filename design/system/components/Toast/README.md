# Toast

A short confirmation at the bottom of the screen after a move (applied, dismissed, undone, saved), with an Undo action.

- **shadcn/ui:** `Sonner`: `toast("Moved to Applied", { action: { label: "Undo", onClick } })`, `position="bottom-center"`, `duration={8000}`; `toastOptions.classNames` set to `bg-inverse text-inverse-foreground`.
- Provide: message (past tense, under 40 characters), optional Undo handler.
- Position: bottom-centre on desktop; above the tab bar on mobile.
- Stays 8 seconds, pauses on hover or focus, never auto-dismisses while focused. `role="status"` so it is announced.
- Undo restores the job to where it was and shows "Moved back to Jobs".
- One toast at a time; a new one replaces the old.
