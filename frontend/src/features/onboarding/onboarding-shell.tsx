"use client"

import { CheckIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense } from "react"

import { Brand } from "@/components/layout/brand"
import { LinkSpinner } from "@/components/shared/link-spinner"
import { useProfile } from "@/lib/api/queries"
import { cn } from "@/lib/utils"

const steps = [
  { href: "/onboarding/cv", label: "Upload CV" },
  { href: "/onboarding/profile", label: "Review profile" },
  { href: "/onboarding/preferences", label: "Job preferences" },
]

/** A step opens once what it needs exists: review needs a profile, preferences a confirmed one. */
function Steps() {
  const pathname = usePathname()
  const replace = useSearchParams().get("replace") === "1"
  const profile = useProfile().data
  const current = steps.findIndex((s) => pathname.startsWith(s.href))
  const confirmed = Boolean(profile?.confirmedAt)
  const open = [true, Boolean(profile), confirmed]
  const done = [Boolean(profile), confirmed, false]

  return (
    <nav aria-label="Setup steps" className="ml-auto">
      <ol className="flex items-center gap-2 text-[13px] text-muted-foreground">
        {steps.map((step, i) => {
          const active = i === current
          const complete = done[i] && !active
          const content = (
            <>
              <span
                className={cn(
                  "grid size-[22px] place-items-center rounded-full border bg-card font-mono text-[11px]",
                  active && "border-primary bg-primary text-primary-foreground",
                  complete && "border-transparent bg-brand-soft text-brand-ink"
                )}
              >
                {complete ? <CheckIcon className="size-3" aria-label="Done" /> : i + 1}
              </span>
              <span className="max-sm:sr-only">{step.label}</span>
            </>
          )
          const box = "flex min-h-8 items-center gap-2 rounded-md px-1"
          return (
            <li key={step.href} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="h-px w-4 bg-border" />}
              {open[i] || active ? (
                <Link
                  href={replace ? `${step.href}?replace=1` : step.href}
                  aria-current={active ? "step" : undefined}
                  className={cn(box, "hover:text-foreground", active && "font-semibold text-foreground")}
                >
                  {content}
                  <LinkSpinner className="size-3.5" />
                </Link>
              ) : (
                <span aria-disabled="true" title="Finish the earlier step first" className={cn(box, "cursor-not-allowed")}>
                  {content}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function OnboardingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-10 flex items-center gap-4 border-b bg-background/85 px-4 py-3 backdrop-blur-md md:px-8">
        <Brand />
        <Suspense>
          <Steps />
        </Suspense>
      </header>
      <main className="mx-auto grid w-full max-w-[720px] gap-6 px-4 py-10 md:px-6">{children}</main>
    </div>
  )
}

export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <h1 className="text-[32px] leading-[38px] font-semibold tracking-[-0.03em]">{title}</h1>
      <p className="max-w-[560px] text-[15px] leading-6 text-muted-foreground">{children}</p>
    </div>
  )
}
