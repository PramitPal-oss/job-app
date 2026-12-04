"use client"

import { SearchIcon } from "lucide-react"
import * as React from "react"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"

/** Debounced: the URL (and so the request) changes 300 ms after typing stops. "/" focuses it. */
export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = React.useState(value)
  const [seen, setSeen] = React.useState(value)
  const input = React.useRef<HTMLInputElement>(null)
  const latest = React.useRef(onChange)

  // Follow the URL when it changes elsewhere (Back, "Clear filters").
  if (value !== seen) {
    setSeen(value)
    if (value !== draft.trim()) setDraft(value)
  }
  React.useEffect(() => {
    latest.current = onChange
  })
  React.useEffect(() => {
    if (draft.trim() === value) return
    const timer = setTimeout(() => latest.current(draft.trim()), 300)
    return () => clearTimeout(timer)
  }, [draft, value])
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input, textarea, [contenteditable], [role=dialog]")) return
      e.preventDefault()
      input.current?.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <InputGroup className="h-9 flex-1 basis-60 bg-card">
      <InputGroupAddon>
        <SearchIcon aria-hidden />
      </InputGroupAddon>
      <InputGroupInput ref={input} type="search" aria-label="Search jobs" placeholder="Search title, company or skill" maxLength={100} value={draft} onChange={(e) => setDraft(e.target.value)} />
      <InputGroupAddon align="inline-end" className="max-md:hidden">
        <Kbd>/</Kbd>
      </InputGroupAddon>
    </InputGroup>
  )
}
