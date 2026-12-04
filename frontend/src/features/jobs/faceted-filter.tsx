"use client"

import { CheckIcon, CirclePlusIcon } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

export type FacetOption = { label: string; value: string; count?: number }

type Props = {
  title: string
  options: FacetOption[]
  selected: string[]
  onChange: (values: string[]) => void
  single?: boolean
  onOpen?: () => void
}

/** Adapted from design/system/shadcn/components/faceted-filter.tsx */
export function FacetedFilter({ title, options, selected, onChange, single, onOpen }: Props) {
  const chosen = new Set(selected.map((s) => s.toLowerCase()))
  const isOn = (value: string) => chosen.has(value.toLowerCase())
  const toggle = (value: string) => {
    if (single) return onChange(isOn(value) ? [] : [value])
    onChange(isOn(value) ? selected.filter((s) => s.toLowerCase() !== value.toLowerCase()) : [...selected, value])
  }
  const labels = selected.map((s) => options.find((o) => o.value.toLowerCase() === s.toLowerCase())?.label ?? s)

  return (
    <Popover onOpenChange={(open) => open && onOpen?.()}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={cn("h-8 shadow-none", selected.length ? "border-input" : "border-dashed border-border-strong")}>
          <CirclePlusIcon className="text-muted-foreground" aria-hidden />
          {title}
          {selected.length > 0 && (
            <>
              <Separator orientation="vertical" className="mx-0.5 data-[orientation=vertical]:h-4" />
              {(selected.length > 2 ? [`${selected.length} selected`] : labels).map((label) => (
                <Badge key={label} variant="secondary" className="rounded-[5px] px-1.5">
                  {label}
                </Badge>
              ))}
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
              {options.map((option) => (
                <CommandItem key={option.value} value={option.label} onSelect={() => toggle(option.value)} aria-checked={isOn(option.value)}>
                  <span
                    aria-hidden
                    className={cn("flex size-4 items-center justify-center rounded-[4px] border border-input", isOn(option.value) ? "border-primary bg-primary text-primary-foreground" : "[&_svg]:invisible")}
                  >
                    <CheckIcon className="size-3 text-current" />
                  </span>
                  <span className="flex-1">{option.label}</span>
                  {isOn(option.value) && <span className="sr-only">selected</span>}
                  {option.count !== undefined && <span className="font-mono text-xs text-muted-foreground">{option.count}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
            {selected.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => onChange([])} className="justify-center">
                    Clear filter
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
