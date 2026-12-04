import { CheckIcon, MinusIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Row({ label, skills, matched }: { label: string; skills: string[]; matched: boolean }) {
  if (!skills.length) return null
  const Icon = matched ? CheckIcon : MinusIcon
  return (
    <ul aria-label={`${label} skills`} className="flex flex-wrap items-center gap-1.5">
      <li aria-hidden className="w-14 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </li>
      {skills.map((skill) => (
        <li
          key={skill}
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-xs font-medium",
            matched ? "border-transparent bg-brand-soft text-brand-ink" : "border-dashed border-border-strong text-muted-foreground"
          )}
        >
          <Icon aria-hidden className="size-3 stroke-[2.4]" />
          <span className="sr-only">{label}: </span>
          {skill}
        </li>
      ))}
    </ul>
  )
}

export function SkillChips({ matched, missing, limit }: { matched: string[]; missing: string[]; limit?: number }) {
  return (
    <div className="grid gap-1.5">
      <Row label="Matched" skills={matched.slice(0, limit)} matched />
      <Row label="Missing" skills={missing.slice(0, limit)} matched={false} />
    </div>
  )
}
