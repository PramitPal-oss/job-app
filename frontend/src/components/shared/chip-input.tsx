"use client"

import { XIcon } from "lucide-react"
import * as React from "react"

import { cn } from "@/lib/utils"

type Props = {
  id: string
  value: string[]
  onChange: (value: string[]) => void
  placeholder: string
  /** Strikes words through, so the exclude list reads differently without relying on colour. */
  exclude?: boolean
  invalid?: boolean
  describedBy?: string
}

/** Enter or comma adds; Backspace on an empty input removes the last one. Duplicates are ignored. */
export function ChipInput({ id, value, onChange, placeholder, exclude, invalid, describedBy }: Props) {
  const [draft, setDraft] = React.useState("")

  function add(raw: string) {
    const next = [...value]
    for (const part of raw.split(",").map((p) => p.trim())) {
      if (part && !next.some((v) => v.toLowerCase() === part.toLowerCase())) next.push(part)
    }
    if (next.length !== value.length) onChange(next)
    setDraft("")
  }

  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-1.5 py-1 shadow-xs has-[input:focus-visible]:border-ring has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-ring has-[[aria-invalid=true]]:border-destructive">
      {value.map((item) => (
        <span
          key={item}
          className={cn("inline-flex h-[26px] items-center gap-0.5 rounded-sm border bg-muted pr-0.5 pl-2 text-[13px] font-medium", exclude && "text-muted-foreground line-through")}
        >
          {item}
          <button
            type="button"
            aria-label={`Remove ${item}`}
            className="grid size-[22px] place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={() => onChange(value.filter((v) => v !== item))}
          >
            <XIcon className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="h-[26px] min-w-28 flex-1 bg-transparent px-1 text-base outline-hidden focus-visible:outline-none md:text-sm"
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            add(draft)
          } else if (e.key === "Backspace" && !draft) {
            onChange(value.slice(0, -1))
          }
        }}
        onBlur={() => add(draft)}
      />
    </div>
  )
}
