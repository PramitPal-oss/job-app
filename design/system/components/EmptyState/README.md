# EmptyState

A centred message that replaces a list or form when there is nothing to show, or when something failed and blocks the page.

- **shadcn/ui:** `Empty` + `EmptyHeader` + `EmptyMedia variant="icon"` + `EmptyTitle` + `EmptyDescription` + `EmptyContent` (actions).
- Provide: icon, title (states the situation), text (one or two sentences: why, and what to do), up to two actions.
- Variants: neutral (no jobs yet, no filter results, empty Applied/Dismissed), `jt-empty--destructive` (CV couldn't be read, fetch failed with nothing saved), `jt-empty--warning` (job search limit with nothing saved).
- The icon is decorative; the title carries the meaning.
