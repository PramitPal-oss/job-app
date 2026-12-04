# FacetedFilter

A dashed "+ Filter" button that opens a searchable, multi-select list with result counts; the chosen values show as small chips on the button.

- **shadcn/ui:** the data-table faceted filter pattern: `Popover` + `PopoverTrigger asChild` wrapping `Button variant="outline" size="sm" className="border-dashed"`, `PopoverContent className="w-[240px] p-0" align="start"`, and inside it `Command`, `CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup`, `CommandItem`, `CommandSeparator`. Selected values render as `Badge variant="secondary"` after a `Separator orientation="vertical"`. A ready-made `faceted-filter.tsx` is in `shadcn/components/`.
- Provide: title, options `{label, value, count}`, the selected set and onChange.
- One or two selections show as chips; three or more collapse to "3 selected".
- Each row has a checkbox square (filled `--primary` with a check when on) and a mono count on the right, so selection is never colour-only.
- "Clear filters" appears at the bottom only when something is selected. A "Reset" ghost button after the facets clears all of them.
- Used for Location, Work mode, Source and Posted on the Jobs toolbar. On phones, the same lists sit inside a bottom Sheet.
