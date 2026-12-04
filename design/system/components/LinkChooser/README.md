# LinkChooser

A split "Open job" button whose chevron opens a DropdownMenu listing every place the job is posted, with the destination URL under each source name.

- **shadcn/ui:** `ButtonGroup` with two `Button`s (default variant; the chevron one `size="icon"`) + `DropdownMenu` / `DropdownMenuContent align="start"` / `DropdownMenuLabel` / `DropdownMenuItem asChild` wrapping an `<a target="_blank" rel="noopener">`.
- Provide: the list of `{source, url}`. The main button opens the first link; the menu lists all of them.
- The URL line is Geist Mono, muted, truncated with an ellipsis so people see where they're going.
- With one link, render a plain "Open job" Button with no chevron.
- Keyboard: Enter/Space or ArrowDown opens; arrows move; Esc closes and returns focus (Radix does this for you).
