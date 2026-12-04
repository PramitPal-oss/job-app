import { BriefcaseIcon } from "lucide-react"

export function Brand() {
  return (
    <div className="flex items-center gap-2.5 text-[15px] leading-5 font-semibold tracking-[-0.015em] text-foreground">
      <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground shadow-xs">
        <BriefcaseIcon className="size-[15px]" aria-hidden />
      </span>
      Job Tracker
    </div>
  )
}
