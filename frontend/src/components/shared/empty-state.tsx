import type { LucideIcon } from "lucide-react"

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { cn } from "@/lib/utils"

type Props = {
  icon: LucideIcon
  title: string
  children: React.ReactNode
  actions?: React.ReactNode
  tone?: "neutral" | "destructive" | "warning"
}

const tones = {
  neutral: "border bg-card shadow-sm",
  destructive: "bg-destructive-soft text-destructive-ink",
  warning: "bg-warning-soft text-warning-ink",
}

export function EmptyState({ icon: Icon, title, children, actions, tone = "neutral" }: Props) {
  return (
    <Empty className="py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon" className={cn("size-[52px] rounded-xl", tones[tone])}>
          <Icon className="size-[22px]" aria-hidden />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
      {actions && <EmptyContent className="flex-row flex-wrap justify-center">{actions}</EmptyContent>}
    </Empty>
  )
}
