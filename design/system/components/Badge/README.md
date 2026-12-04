# Badge

A short label next to a job title for a fact the user should notice, such as "Possible duplicate" or "2 links".

- **shadcn/ui:** `Badge` variants: `outline` (counts, "2 links"), `secondary` (filter chips), plus a custom `warning` variant (`bg-warning-soft text-warning-ink border-transparent`) for "Possible duplicate".
- Always text, optionally with an icon; never a coloured dot alone.
- `jt-badge--warning` only for "Possible duplicate". `jt-badge--brand` for status the user created (Applied). Neutral for counts and "New".
- One or two badges per card at most.
