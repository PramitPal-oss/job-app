# SegmentedControl

A row of toggle buttons for a short, fixed set of options; used for work mode (Remote, Hybrid, Office).

- **shadcn/ui:** `ToggleGroup type="multiple" variant="outline"` (work mode) on a `bg-muted` track; pressed items get `data-[state=on]:bg-card data-[state=on]:shadow-xs` and a Check icon.
- Provide: options and the selected set. Multi-select uses `aria-pressed` on each button; single-select uses radio semantics.
- A selected option gets the `accent-soft` fill **and** a check icon, so selection never depends on colour alone.
- Keep it to 2-4 options; longer lists use a select or TagInput.
