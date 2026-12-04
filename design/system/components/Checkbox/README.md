# Checkbox

A native checkbox with a visible label, used for the privacy and consent confirmations before CV upload.

- **shadcn/ui:** `Checkbox` + `Label` inside `Field orientation="horizontal"`; checked uses `--primary`.
- Provide: the label text (full sentence, written as the user's own statement).
- Never pre-tick consent boxes. Upload stays disabled until both are ticked.
- The whole label is clickable; focus ring goes on the box.
