# Select

Pick one value from a short list, such as sort order or notice period: a trigger that shows the current value and a listbox with a check on the selected item.

- **shadcn/ui:** `Select`, `SelectTrigger` (add `className="shadow-xs"`), `SelectValue`, `SelectContent position="popper"`, `SelectItem`, `SelectLabel`, `SelectSeparator`. Size `sm` = `className="h-8 text-[13px]"`.
- Trigger: 36px, `--input` border, `--card` fill, chevron in `--muted-foreground`. Open: `--ring` border plus a 3px `--brand-soft` halo; the chevron turns.
- Content: `--popover`, `--border`, `rounded-md`, `shadow-lg`, 4px padding; it fades and rises 4px.
- Items: 32px, `rounded-sm`; hover/highlight `--accent`; selected item shows a check on the right. Keyboard focus adds a 2px inset `--ring`.
- A prefix inside the trigger ("Sort:") is `--muted-foreground` and saves a separate label in toolbars. In forms, use a visible label above instead.
- Use Select for 2-10 options. Longer or searchable lists use the Combobox (FacetedFilter). Never ship a bare native `<select>` on desktop; shadcn's `NativeSelect` is acceptable only inside a mobile Sheet.
