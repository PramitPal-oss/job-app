# Button

Buttons trigger one action; use **primary** (ink-black fill) for the single main action in a view, such as "Send code", "Confirm" or "Open job".

- **shadcn/ui:** `Button`: default variant = primary (ink), `outline` = secondary, `ghost` = quiet, `link`, `destructive`; sizes `sm` (h-8), default (h-9), `lg` (h-11 on sign-in), `icon`. Loading = `Spinner` + `disabled`. Split buttons use `ButtonGroup`.
- Variants: `jt-btn` (secondary: surface, hairline border, `shadow-xs`), `jt-btn--primary` (ink-black `primary` fill with a faint top highlight), `jt-btn--quiet` (low-emphasis, e.g. Dismiss), `jt-btn--link` (text actions like "Fill in manually", "Change email"), `jt-btn--destructive` (destructive, only inside a confirm dialog or Profile danger zone).
- Sizes: default 36px (`--control-height`), `jt-btn--sm` 30px for card actions, `jt-btn--lg` 44px for the one action on sign-in. Buttons press down 1px on click. On touch layouts keep a 44px hit area around small buttons.
- Labels are verb-first, sentence case: "Mark as applied", not "Applied?".
- Icons sit before the label (after it only for the external-link arrow). Icon-only buttons need `aria-label`.
- Loading: add `is-loading`, `aria-busy="true"`, swap the icon for `loader` and change the label ("Refreshing…").
- Disabled: use `disabled` and say why in the label or next to it ("Resend code in 0:42").
- A button that opens an external site is an `<a target="_blank" rel="noopener">` with the `external` icon and a visually hidden "(opens in a new tab)".
