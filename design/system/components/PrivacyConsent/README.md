# PrivacyConsent

The block above the CV drop zone that asks the user to remove identifying details and to consent to free-tier AI processing.

- **shadcn/ui:** `Alert` (info) with a list, `Alert` (warning), and two `Checkbox` + `Label` rows in `Field orientation="horizontal"`.
- Two notes (info: what to remove; warning: training disclosure) and two unticked checkboxes.
- Upload stays disabled until both are ticked. "Fill in manually" is always available and needs no consent.
- Keep the wording plain and specific: say *what* may happen to the text ("may be used to train its models"), not "may be processed".
