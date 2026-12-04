import { cn } from "@/lib/utils"

export function initials(name: string) {
  const words = name.replace(/[()]/g, " ").split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w))
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? words[0]?.[1] ?? "")).toUpperCase()
}

/** Two letters. Real logos are never fetched. */
export function CompanyTile({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-[42px] shrink-0 place-items-center rounded-md border bg-muted text-sm font-semibold tracking-tight", className)}>
      {initials(name)}
    </span>
  )
}
