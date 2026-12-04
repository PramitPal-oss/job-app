# JobsToolbar

The controls above the job list: search, filters (location, work mode, source, posted date), sort, Refresh, last-updated time and the daily API usage counters.

- **shadcn/ui:** `InputGroup` (search + `Kbd`), `Select` for sort, four `FacetedFilter`s, ghost `Button` "Reset", outline `Button` Refresh with `Spinner` while loading; usage meters are `Progress` at h-1.
- Provide: current query, filters, sort (`Best match` | `Newest`), last refresh time, usage `{searches: used/limit, ai: used/limit}`.
- Active filters appear as removable chips under the selects, with "Clear all".
- Refresh fetches new jobs from the sources and spends one job search. While refreshing, the button shows `is-loading` and the list keeps showing saved jobs.
- Usage counters reset daily. When a counter is full it turns `warning-ink`, gains weight, and a matching Alert appears above the list.
- Mobile: search + a "Filters" button with the active count; filters and sort open in a bottom sheet.
