# Skeleton

Grey placeholder blocks shaped like job cards, shown while jobs load for the first time.

- **shadcn/ui:** `Skeleton` shaped like the card (`h-[18px] w-1/2`; ring `size-[54px] rounded-full`).
- Show 3-4 card skeletons; mark the list `aria-busy="true"` with a label "Loading jobs".
- Use only on first load. On Refresh, keep the current list and show the loading button instead.
- The shimmer stops when the user prefers reduced motion.
