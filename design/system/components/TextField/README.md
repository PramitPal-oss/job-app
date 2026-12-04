# TextField

A labelled input (also select and textarea) with optional help or error text below it.

- **shadcn/ui:** `Field` + `FieldLabel` + `Input` / `Textarea` + `FieldDescription` / `FieldError`; search with an icon or Kbd uses `InputGroup` + `InputGroupAddon`.
- Provide: `label` (always visible, never placeholder-only), the input, and either help text or an error.
- Errors: set `aria-invalid="true"`, link the message with `aria-describedby`, and start the message with the `alert` icon so the state is not colour-only. Say how to fix it.
- Placeholders show an example ("you@example.com"), never the label.
- Single-choice lists use the **Select** component (shadcn `Select`), never a bare native select; `jt-textarea` is for descriptions in work history.
