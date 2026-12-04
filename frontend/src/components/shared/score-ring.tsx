import { ListChecksIcon, SparklesIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type Props = { value: number; kind: "ai" | "basic"; surface?: "card" | "muted"; className?: string }

/** AI = brand ring. Basic = grey ring in a dashed outline. The label always says which. */
export function ScoreBadge({ value, kind, surface = "card", className }: Props) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  const ai = kind === "ai"
  const label = ai ? "AI score" : "Basic score"
  const Icon = ai ? SparklesIcon : ListChecksIcon

  return (
    <div role="img" aria-label={`${label} ${v} out of 100`} className={cn("flex shrink-0 flex-col items-center gap-1.5", className)}>
      <div
        aria-hidden
        className={cn("relative grid size-[54px] place-items-center rounded-full", !ai && "outline-1 outline-offset-[3px] outline-border-strong outline-dashed")}
        style={{ background: `conic-gradient(${ai ? "var(--brand)" : "var(--muted-foreground)"} ${v}%, var(--track) 0)` }}
      >
        <div className={cn("absolute inset-1 rounded-full", surface === "muted" ? "bg-muted" : "bg-card")} />
        <span className="relative font-mono text-base font-medium tracking-tight">{v}</span>
      </div>
      <span aria-hidden className={cn("inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap", ai ? "text-brand-ink" : "text-muted-foreground")}>
        <Icon className="size-3" />
        {label}
      </span>
    </div>
  )
}
