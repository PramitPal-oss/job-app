"use client"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useMediaQuery } from "@/lib/hooks"

type Props = { title?: string; onClose: () => void; children: (full: boolean) => React.ReactNode; open: boolean }

export function JobPanel({ title, open, onClose, children }: Props) {
  const wide = useMediaQuery("(min-width: 1100px)")
  const phone = useMediaQuery("(max-width: 767px)")

  if (wide) {
    if (!open) return null
    return (
      <aside
        aria-label="Job details"
        className="sticky top-0 h-svh w-[480px] shrink-0 border-l shadow-lg"
        onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && onClose()}
      >
        {children(false)}
      </aside>
    )
  }
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" showCloseButton={false} className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[480px] max-md:data-[side=right]:sm:max-w-none">
        <SheetTitle className="sr-only">{title ?? "Job details"}</SheetTitle>
        <SheetDescription className="sr-only">Job details</SheetDescription>
        {children(phone)}
      </SheetContent>
    </Sheet>
  )
}
