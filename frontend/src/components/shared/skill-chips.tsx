import { CheckIcon, MinusIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type Props = { matched: string[]; missing: string[]; limit?: number; compact?: boolean }

function Chip({ skill, matched, compact }: { skill: string; matched: boolean; compact?: boolean }) {
  const Icon = matched ? CheckIcon : MinusIcon
  return (
    <li
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border font-medium",
        compact ? "h-[22px] px-[7px] text-[11px]" : "h-6 px-2 text-xs",
        matched ? "border-transparent bg-brand-soft text-brand-ink" : "border-dashed border-border-strong text-muted-foreground"
      )}
    >
      <Icon aria-hidden className={cn("stroke-[2.4]", compact ? "size-[11px]" : "size-3")} />
      <span className="sr-only">{matched ? "Matched" : "Missing"}: </span>
      {skill}
    </li>
  )
}

/** Matched and missing never differ by colour alone: icon, outline and words as well. */
export function SkillChips({ matched, missing, limit, compact }: Props) {
  const rows = [
    ["Matched", matched.slice(0, limit), true],
    ["Missing", missing.slice(0, limit), false],
  ] as const

  if (compact) {
    if (!matched.length && !missing.length) return null
    return (
      <ul aria-label="Skills" className="mt-[3px] flex flex-wrap gap-1">
        {rows.flatMap(([, skills, isMatched]) => skills.map((s) => <Chip key={`${isMatched}-${s}`} skill={s} matched={isMatched} compact />))}
      </ul>
    )
  }

  return (
    <div className="grid gap-2">
      {rows.map(
        ([label, skills, isMatched]) =>
          skills.length > 0 && (
            <div key={label} className="grid grid-cols-[64px_minmax(0,1fr)] items-start gap-2">
              <span aria-hidden className="pt-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {label}
              </span>
              <ul aria-label={`${label} skills`} className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <Chip key={s} skill={s} matched={isMatched} />
                ))}
              </ul>
            </div>
          )
      )}
    </div>
  )
}
