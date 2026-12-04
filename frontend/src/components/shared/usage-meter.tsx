import { cn } from "@/lib/utils"

export function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const full = used >= limit
  return (
    <span className={cn("inline-flex items-center gap-2", full && "font-semibold text-warning-ink")}>
      {label}
      <span className="font-mono">
        {used}/{limit}
      </span>
      <span aria-hidden className="h-1 w-12 overflow-hidden rounded-full bg-track">
        <span
          className={cn("block h-full rounded-full", full ? "bg-warning-ink" : "bg-muted-foreground")}
          style={{ width: `${limit ? Math.min(100, (used / limit) * 100) : 100}%` }}
        />
      </span>
    </span>
  )
}
