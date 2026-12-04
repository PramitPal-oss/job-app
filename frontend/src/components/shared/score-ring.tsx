import { ListChecksIcon, SparklesIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type Props = { value: number; kind: "ai" | "basic"; surface?: "card" | "muted"; size?: "sm" | "md"; className?: string }

/** AI = brand ring. Basic = grey ring in a dashed outline. The label always says which. */
export function ScoreBadge({ value, kind, surface = "card", size = "md", className }: Props) {
  const small = size === "sm"
  const v = Math.max(0, Math.min(100, Math.round(value)))
  const ai = kind === "ai"
  const label = ai ? "AI score" : "Basic score"
  const Icon = ai ? SparklesIcon : ListChecksIcon

  return (
    <div role="img" aria-label={`${label} ${v} out of 100`} className={cn("flex shrink-0 flex-col items-center", small ? "gap-[3px]" : "gap-1.5", className)}>
      <div
        aria-hidden
        className={cn("relative grid place-items-center rounded-full", small ? "size-10" : "size-[54px]", !ai && "outline-1 outline-border-strong outline-dashed", !ai && (small ? "outline-offset-2" : "outline-offset-[3px]"))}
        style={{ background: `conic-gradient(${ai ? "var(--brand)" : "var(--muted-foreground)"} ${v}%, var(--track) 0)` }}
      >
        <div className={cn("absolute rounded-full", small ? "inset-[3px]" : "inset-1", surface === "muted" ? "bg-muted" : "bg-card")} />
        <span className={cn("relative font-mono font-medium tracking-tight", small ? "text-[13px]" : "text-base")}>{v}</span>
      </div>
      <span aria-hidden className={cn("inline-flex items-center gap-1 font-semibold whitespace-nowrap", small ? "text-[10px] leading-3" : "text-[11px]", ai ? "text-brand-ink" : "text-muted-foreground")}>
        <Icon className={small ? "size-2.5" : "size-3"} />
        {label}
      </span>
    </div>
  )
}
