"use client"

import { ChevronDownIcon, ExternalLinkIcon, GlobeIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { JobLink } from "@/lib/api/types"
import { safeHttpUrl } from "@/lib/format"

type Props = { links: JobLink[]; onOpen: (link: JobLink) => void; offline?: boolean; size?: "sm" | "default" }

/** "Open job", split into a menu when the job is listed in several places. */
export function SourcePicker({ links, onOpen, offline, size = "sm" }: Props) {
  // Links come from outside: anything that isn't http(s) is dropped.
  const usable = links.filter((l) => safeHttpUrl(l.url))
  const first = usable[0]

  if (!first || offline) {
    return (
      <Button size={size} disabled>
        Open job <ExternalLinkIcon aria-hidden />
      </Button>
    )
  }

  const main = (
    <Button size={size} asChild>
      <a href={first.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen(first)}>
        Open job
        <ExternalLinkIcon aria-hidden />
        <span className="sr-only">(opens {first.platform} in a new tab)</span>
      </a>
    </Button>
  )
  if (usable.length === 1) return main

  return (
    <ButtonGroup>
      {main}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size={size === "sm" ? "icon-sm" : "icon"} aria-label={`Choose from ${usable.length} links`}>
            <ChevronDownIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[min(340px,90vw)]">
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
    </ButtonGroup>
  )
}
