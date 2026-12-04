"use client"

import { ExternalLinkIcon, GlobeIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { JobLink } from "@/lib/api/types"
import { safeHttpUrl } from "@/lib/format"

type Props = { title: string; links: JobLink[]; onOpen: (link: JobLink) => void; offline?: boolean }

/** The row's "open" icon: a link, or a menu when the job is listed in several places. */
export function SourcePicker({ title, links, onOpen, offline }: Props) {
  // Links come from outside: anything that isn't http(s) is dropped.
  const usable = links.filter((l) => safeHttpUrl(l.url))
  const first = usable[0]
  const icon = <ExternalLinkIcon aria-hidden />

  if (!first || offline) {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-label={`Open ${title}`} title="Open job">
        {icon}
      </Button>
    )
  }
  if (usable.length === 1) {
    return (
      <Button variant="ghost" size="icon-sm" asChild>
        <a href={first.url} target="_blank" rel="noopener noreferrer" title="Open job" aria-label={`Open ${title} on ${first.platform} (new tab)`} onClick={() => onOpen(first)}>
          {icon}
        </a>
      </Button>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" title="Open job" aria-label={`Open ${title}: choose from ${usable.length} links`}>
          {icon}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(340px,90vw)]">
        <DropdownMenuLabel>Listed in {usable.length} places</DropdownMenuLabel>
        {usable.map((link) => (
          <DropdownMenuItem key={link.url} asChild>
            <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen(link)}>
              <GlobeIcon aria-hidden />
              <span className="grid min-w-0 flex-1">
                <span>{link.platform}</span>
                <span className="truncate font-mono text-[11px] text-muted-foreground">{link.url.replace(/^https?:\/\//, "")}</span>
              </span>
              <ExternalLinkIcon aria-hidden />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
