# SkillChip

Small chips listing the skills a job asks for, split into **Matched** (in your profile) and **Missing** (not in your profile).

- **shadcn/ui:** `Badge`: matched `className="bg-brand-soft text-brand-ink border-transparent"` with a Check icon; missing `variant="outline" className="border-dashed border-border-strong text-muted-foreground"` with a Minus icon.
- Matched: `accent-soft` fill, check icon. Missing: dashed outline, minus icon, muted text. Each row also has a visible "Matched" / "Missing" label and hidden "Matched:" / "Missing:" prefixes for screen readers.
- Show up to 5 of each on a card; the details panel shows all.
- Missing is neutral, not red: a missing skill is information, not an error.
