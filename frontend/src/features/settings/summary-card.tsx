"use client"

import { useMutation } from "@tanstack/react-query"
import { CheckIcon, PencilIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAiAllowance } from "@/features/ai/use-ai-allowance"
import { errorMessage } from "@/features/auth/messages"
import { ApiError } from "@/lib/api/client"
import { writeSummaryWithAi } from "@/lib/api/endpoints"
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

/** AI versions to choose from. Nothing changes until one is picked, and nothing is saved until "Save changes". */
function AiOptions({ ai, onUse }: { ai: ReturnType<typeof useMutation<string[], Error, void>>; onUse: (text: string) => void }) {
  const failure =
    ai.error instanceof ApiError && ai.error.code === "AI_UNAVAILABLE" ? "AI couldn't write a summary right now. Try again, or write your own." : ai.error && errorMessage(ai.error)

  return (
    <div aria-live="polite" className="grid gap-2">
      {ai.isPending && <p className="text-[13px] text-muted-foreground">AI is writing…</p>}
      {failure && <p className="text-[13px] text-destructive-ink">{failure}</p>}
      {ai.data && !ai.isPending && (
        <div className="grid gap-2 rounded-lg border border-dashed border-border-strong p-3">
          <div className="flex items-center gap-2">
            <p className="mr-auto text-xs text-muted-foreground">Written from your saved profile. AI can make mistakes, so check the facts.</p>
            <Button type="button" variant="ghost" size="sm" onClick={() => ai.reset()}>
              Close
            </Button>
          </div>
          <ol aria-label="AI summary options" className="grid gap-2">
            {ai.data.map((option, i) => (
              <li key={option} className="grid gap-2 rounded-md border bg-card p-3">
                <p className="text-sm leading-6">{option}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground">{option.split(/\s+/).length} words</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Use option ${i + 1}`}
                    onClick={() => {
                      onUse(option)
                      ai.reset()
                    }}
                  >
                    Use this
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}

export function SummaryCard({ value, topSkills, onChange }: { value: string; topSkills: string[]; onChange: (v: string) => void }) {
  const [editing, setEditing] = React.useState(false)
  const [before, setBefore] = React.useState("")
  const input = React.useRef<HTMLTextAreaElement>(null)
  const allowance = useAiAllowance("summary")
  const ai = useMutation({ mutationFn: writeSummaryWithAi, onSettled: allowance.refresh })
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
              <>
                <Button type="button" variant="outline" size="sm" disabled={ai.isPending || allowance.blocked} aria-busy={ai.isPending} aria-describedby="summary-ai-allowance" onClick={() => ai.mutate()}>
                  {ai.isPending ? <Spinner /> : <SparklesIcon aria-hidden />} Write with AI
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={edit}>
                  <PencilIcon aria-hidden /> Edit summary
                </Button>
              </>
            )}
          </span>
        </div>
      </div>
      {allowance.message && (
        <p id="summary-ai-allowance" className="text-right text-xs text-muted-foreground">
          Write with AI: {allowance.message}
        </p>
      )}
      <AiOptions ai={ai} onUse={onChange} />
      <p className="text-xs text-muted-foreground">Your top skills are highlighted. Ctrl/⌘ + Enter finishes, Esc cancels.</p>
    </div>
  )
}
