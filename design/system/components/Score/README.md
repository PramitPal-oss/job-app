# Score

The match score for a job: a 0-100 number in a ring, with a label saying how it was made, "AI score" or "Basic score".

- **shadcn/ui:** custom `ScoreRing` (`shadcn/components/score-ring.tsx`); wrap in `Tooltip` to explain the score on hover.
- Provide: `value` (0-100) and `kind` (`ai` | `basic`).
- Drawn as a 54px ring (`jt-ring`, a conic fill on `ring-track`) with the number in Geist Mono inside. **AI score**: emerald `accent` ring and the `ai` icon. **Basic score** (keyword overlap, used when the AI limit is reached): grey `ink-muted` ring inside a dashed outline and the `basic` icon. The text label is always shown, so the two never differ by colour alone.
- No red/amber/green bands: the number and the reason explain the match.
- Screen readers get one label: "AI score 86 out of 100".
