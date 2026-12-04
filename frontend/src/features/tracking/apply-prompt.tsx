"use client"

import { CheckIcon } from "lucide-react"
import * as React from "react"

import { CompanyTile } from "@/components/shared/company-tile"
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { takePending, type OpenedJob } from "@/features/jobs/opened-jobs"
import { useMediaQuery } from "@/lib/hooks"
import { useJobActions } from "./use-job-actions"

/**
 * Asks "Did you apply?" when the person comes back to this tab after opening a job.
 * Nothing is marked without an explicit choice; Esc and the backdrop mean "Not yet".
 */
export function ApplyPrompt() {
  const [job, setJob] = React.useState<OpenedJob | null>(null)
  const { mark } = useJobActions()
  const phone = useMediaQuery("(max-width: 767px)")
  const yes = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return
      const pending = takePending()
      if (pending) setJob(pending)
    }
    // Only on return: not on the click that opened the tab.
    document.addEventListener("visibilitychange", check)
    window.addEventListener("focus", check)
    return () => {
      document.removeEventListener("visibilitychange", check)
      window.removeEventListener("focus", check)
    }
  }, [])

  if (!job) return null
  const close = () => setJob(null)
  const choose = (status: "applied" | "dismissed") => {
    mark(job, status)
    close()
  }

  const card = (
    <div className="flex min-w-0 items-center gap-3 rounded-lg border bg-muted p-3 text-left">
      <CompanyTile name={job.company} className="size-8 shrink-0 bg-card text-xs" />
      <div className="min-w-0">
        <p className="line-clamp-2 font-semibold break-words">{job.title}</p>
        <p className="line-clamp-2 text-[13px] break-words text-muted-foreground">{[job.company, job.location, job.source].filter(Boolean).join(" · ")}</p>
      </div>
    </div>
  )
  const buttons = (
    <>
      <Button variant="ghost" onClick={() => choose("dismissed")}>
        Not interested
      </Button>
      <Button variant="outline" onClick={close}>
        Not yet
      </Button>
      <Button ref={yes} onClick={() => choose("applied")}>
        <CheckIcon aria-hidden /> Yes, I applied
      </Button>
    </>
  )
  const focusYes = (e: Event) => {
    e.preventDefault()
    yes.current?.focus()
  }

  if (phone) {
    return (
      <Drawer open onOpenChange={(open) => !open && close()}>
        <DrawerContent onOpenAutoFocus={focusYes}>
          <DrawerHeader>
            <DrawerTitle>Did you apply?</DrawerTitle>
            <DrawerDescription>You opened this job a moment ago.</DrawerDescription>
          </DrawerHeader>
          <div className="min-w-0 px-4">{card}</div>
          <DrawerFooter className="flex-col-reverse">{buttons}</DrawerFooter>
        </DrawerContent>
      </Drawer>
    )
  }
  return (
    <AlertDialog open onOpenChange={(open) => !open && close()}>
      {/* minmax(0,1fr): grid children must not widen the dialog. */}
      <AlertDialogContent onOpenAutoFocus={focusYes} className="grid-cols-[minmax(0,1fr)] data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Did you apply?</AlertDialogTitle>
          <AlertDialogDescription>You opened this job a moment ago.</AlertDialogDescription>
        </AlertDialogHeader>
        {card}
        <AlertDialogFooter>{buttons}</AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
