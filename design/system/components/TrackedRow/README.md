# TrackedRow

A compact row for a job in the Applied or Dismissed list: title, company and meta, the date it was marked (Applied only), the job link and Undo.

- **shadcn/ui:** `Item` (`ItemMedia` = company tile, `ItemContent` / `ItemTitle` / `ItemDescription`, `ItemActions`) inside an `ItemGroup` with `ItemSeparator`s.
- Provide: job, `markedAt` (Applied), list type.
- Undo moves the job back to Jobs and shows a Toast ("Moved back to Jobs").
- Dismissed rows omit the date column; they show "Dismissed 27 Nov" in the sub line instead.
- Mobile: date and actions wrap under the title.
