"use client"

import { CheckIcon, PencilIcon, TriangleAlertIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { summaryChecks } from "./profile-insights"

const escape = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** The text with starred skills picked out. */
function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>
  const parts = text.split(new RegExp(`(${[...terms].sort((a, b) => b.length - a.length).map(escape).join("|")})`, "gi"))
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-brand-soft box-decoration-clone px-1 py-px font-semibold text-brand-ink">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  )
}

export function SummaryCard({ value, topSkills, onChange }: { value: string; topSkills: string[]; onChange: (v: string) => void }) {
  const [editing, setEditing] = React.useState(false)
  const [before, setBefore] = React.useState("")
  const input = React.useRef<HTMLTextAreaElement>(null)
  const edit = () => {
    setBefore(value)
    setEditing(true)
  }
  React.useEffect(() => {
    if (!editing) return
    input.current?.focus()
    input.current?.setSelectionRange(input.current.value.length, input.current.value.length)
  }, [editing])
  const cancel = () => {
    onChange(before)
    setEditing(false)
  }

  return (
    <div className="grid gap-1.5">
      <span id="summary-label" className="text-sm font-medium">
        Summary
      </span>
      <div className={cn("overflow-hidden rounded-lg border bg-card shadow-sm", editing && "border-ring ring-[3px] ring-brand-soft")}>
        {editing ? (
          <textarea
            ref={input}
            aria-labelledby="summary-label"
            maxLength={2000}
            value={value}
            placeholder="Full-stack engineer with … years building … for …"
            className="block field-sizing-content min-h-32 w-full resize-none bg-transparent px-5 py-4 text-[15px] leading-[25px] outline-none focus-visible:outline-none"
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault()
                cancel()
              } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setEditing(false)
              }
            }}
          />
        ) : (
          <p aria-labelledby="summary-label" className="max-w-[72ch] px-5 py-4 text-[15px] leading-[25px] break-words whitespace-pre-line">
            {value.trim() ? <Highlighted text={value} terms={topSkills} /> : <span className="text-muted-foreground">No summary yet. Two or three sentences on what you build and for whom.</span>}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5 border-t bg-muted/60 py-2.5 pr-2.5 pl-4">
          {summaryChecks(value, topSkills).map((check) => {
            const Icon = check.ok ? CheckIcon : TriangleAlertIcon
            return (
              <span key={check.label} className={cn("inline-flex h-6 items-center gap-1.5 rounded-full border bg-card px-2 text-xs font-medium", !check.ok && "border-dashed border-border-strong text-warning-ink")}>
                <Icon className={cn("size-3", check.ok && "text-brand")} aria-hidden />
                {check.label}
              </span>
            )
          })}
          <span className="ml-auto inline-flex items-center gap-2">
            {editing ? (
              <>
                <span className="font-mono text-[11px] text-muted-foreground">{value.length} / 2000</span>
                <Button type="button" variant="ghost" size="sm" onClick={cancel}>
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={() => setEditing(false)}>
                  Done
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={edit}>
                <PencilIcon aria-hidden /> Edit summary
              </Button>
            )}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Your top skills are highlighted. Ctrl/⌘ + Enter finishes, Esc cancels.</p>
    </div>
  )
}
