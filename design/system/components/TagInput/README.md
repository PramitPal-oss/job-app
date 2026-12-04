# TagInput

An input that collects a list of short values as removable chips: skills, job titles, locations and words to exclude.

- **shadcn/ui:** no shadcn primitive: compose `Badge variant="secondary"` chips with an inline X `button` inside a wrapper styled like `Input`, plus a borderless `input`. Skills can suggest from a `Command` list in a `Popover`.
- Provide: the list, a label, a placeholder that says how to add ("Add a skill and press Enter").
- Enter or comma adds a chip; Backspace in an empty input removes the last one; each chip has a remove button with `aria-label="Remove <value>"`.
- `jt-chip--exclude` strikes the word through so the exclude list reads differently from the include lists without relying on colour.
- Trim whitespace and ignore duplicates (case-insensitive).
