"use client"

import { CheckIcon, CirclePlusIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"

export type FacetOption = { label: string; value: string; count?: number }

type FacetedFilterProps = {
  title: string
  options: FacetOption[]
  selected: string[]
  onChange: (values: string[]) => void
  /** Single choice (e.g. Posted): picking one replaces the other. */
  single?: boolean
}

/** Dashed "+ Title" trigger with a searchable, multi-select Command list and counts. */
export function FacetedFilter({ title, options, selected, onChange, single = false }: FacetedFilterProps) {
  const chosen = new Set(selected)

  function toggle(value: string) {
    if (single) {
      onChange(chosen.has(value) ? [] : [value])
      return
    }
    const next = new Set(chosen)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    onChange(Array.from(next))
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("h-8 gap-1.5 bg-card font-medium shadow-none", chosen.size ? "border-input" : "border-dashed border-border-strong")}
        >
          <CirclePlusIcon className="text-muted-foreground" />
          {title}
          {chosen.size > 0 && (
            <>
              <Separator orientation="vertical" className="mx-0.5 data-[orientation=vertical]:h-4" />
              {chosen.size > 2 ? (
                <Badge variant="secondary" className="rounded-[5px] px-1.5 font-medium">
                  {chosen.size} selected
                </Badge>
              ) : (
                options
                  .filter((o) => chosen.has(o.value))
                  .map((o) => (
                    <Badge key={o.value} variant="secondary" className="rounded-[5px] px-1.5 font-medium">
                      {o.label}
                    </Badge>
                  ))
              )}
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[240px] p-0" align="start">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isOn = chosen.has(option.value)
                return (
                  <CommandItem key={option.value} value={option.label} onSelect={() => toggle(option.value)} data-checked={isOn}>
                    <span
                      className={cn(
                        "flex size-4 items-center justify-center rounded-[4px] border border-input",
                        isOn ? "border-primary bg-primary text-primary-foreground" : "[&_svg]:invisible"
                      )}
                    >
                      <CheckIcon className="size-3 text-current" />
                    </span>
                    <span>{option.label}</span>
                    {option.count !== undefined && (
                      <span className="ml-auto font-mono text-xs text-muted-foreground">{option.count}</span>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {chosen.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => onChange([])} className="justify-center">
                    Clear filters
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
