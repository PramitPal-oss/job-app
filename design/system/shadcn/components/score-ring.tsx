import { ListChecksIcon, SparklesIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type ScoreRingProps = {
  value: number
  kind?: "ai" | "basic"
  size?: number
  /** Colour behind the number; match the surface the ring sits on. */
  surface?: "card" | "muted"
  className?: string
}

/** Match score as a ring. AI = brand ring; Basic = grey ring in a dashed outline. Label always shown. */
export function ScoreRing({ value, kind = "ai", size = 54, surface = "card", className }: ScoreRingProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  const isAI = kind === "ai"
  const label = isAI ? "AI score" : "Basic score"
  const Icon = isAI ? SparklesIcon : ListChecksIcon

  return (
    <div role="img" aria-label={`${label} ${v} out of 100`} className={cn("flex shrink-0 flex-col items-center gap-1.5", className)}>
      <div
        aria-hidden
        className={cn(
          "relative grid place-items-center rounded-full",
          !isAI && "outline outline-1 outline-offset-[3px] outline-dashed outline-border-strong"
        )}
        style={{
          width: size,
          height: size,
          background: `conic-gradient(${isAI ? "var(--brand)" : "var(--muted-foreground)"} ${v}%, var(--track) 0)`,
        }}
      >
        <div className={cn("absolute inset-1 rounded-full", surface === "muted" ? "bg-muted" : "bg-card")} />
        <span className="relative font-mono text-base font-medium tracking-tight">{v}</span>
      </div>
      <span aria-hidden className={cn("inline-flex items-center gap-1 text-[11px] font-semibold", isAI ? "text-brand-ink" : "text-muted-foreground")}>
        <Icon className="size-3" />
        {label}
      </span>
    </div>
  )
}
