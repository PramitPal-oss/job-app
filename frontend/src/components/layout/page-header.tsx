import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

/** `className` centres the title together with the page content below it. */
export function PageHeader({ title, count, className }: { title: string; count?: string; className?: string }) {
  return (
    <header className="sticky top-0 z-10 bg-background/85 backdrop-blur-md">
      <div className={cn("flex items-center gap-3 px-4 pt-5 pb-4 md:px-8", className)}>
        <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.025em]">{title}</h1>
        {count && <Badge variant="outline">{count}</Badge>}
      </div>
    </header>
  )
}
