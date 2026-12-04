"use client"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useMediaQuery } from "@/lib/hooks"

type Props = {
  title?: string
  onClose: () => void
  children: (full: boolean) => React.ReactNode
  open: boolean
  /** Shown on wide screens when nothing is selected. Without it the column disappears. */
  empty?: React.ReactNode
}

/** A floating card beside the list on wide screens, a sheet below, full screen on phones. */
export function JobPanel({ title, open, onClose, children, empty }: Props) {
  const wide = useMediaQuery("(min-width: 1100px)")
  const phone = useMediaQuery("(max-width: 767px)")

  if (wide) {
    if (!open && !empty) return null
    return (
      <aside
        aria-label="Job details"
        className="my-4 mr-4 flex max-h-[calc(100svh-2rem)] w-[430px] shrink-0 flex-col self-start overflow-hidden rounded-xl border bg-card shadow-lg min-[1280px]:w-[500px]"
        onKeyDown={(e) => open && e.key === "Escape" && !e.defaultPrevented && onClose()}
      >
        {open ? children(false) : empty}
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
