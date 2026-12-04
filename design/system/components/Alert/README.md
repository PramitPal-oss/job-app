# Alert

An inline message above content for a condition the user should know about: a limit reached, a fetch that failed, being offline, or an AI disclaimer.

- **shadcn/ui:** `Alert` + `AlertTitle` + `AlertDescription`; add `warning` and `info` variants beside shadcn's `destructive`.
- Provide: tone (`info` default, `warning`, `danger`, `neutral`), icon, title, body, optional action.
- Every alert has an icon **and** a title that states the condition in words.
- `warning` for limits (AI scoring, job search). `danger` for failures (fetch failed, CV not readable). `info` for offline, privacy and the AI disclaimer.
- Failures use `role="alert"`; the rest `role="status"` or `role="note"`.
- Say what still works ("Your saved jobs are still here") and what to do next.
