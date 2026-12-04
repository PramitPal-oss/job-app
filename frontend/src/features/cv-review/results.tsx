"use client"

import { CheckIcon, CopyIcon, SparklesIcon, ListChecksIcon } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { CvReview, ReviewItem, ReviewPriority } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const PRIORITIES: ReviewPriority[] = ["high", "medium", "low"]
const label: Record<ReviewPriority, string> = { high: "High", medium: "Medium", low: "Low" }
const tone: Record<ReviewPriority, string> = { high: "bg-destructive-soft text-destructive-ink", medium: "bg-warning-soft text-warning-ink", low: "bg-info-soft text-info-ink" }
const chip = "rounded-full px-2 py-0.5 text-[11px] font-semibold"
const card = "rounded-xl border bg-card shadow-sm"
const pressed = "h-7 rounded-[5px] px-2.5 text-xs font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"

/** Placeholders such as [X] are marked, so nobody pastes them by mistake. */
function Rewrite({ text }: { text: string }) {
  return text.split("\n").map((line, i) => (
    <p key={i} className="break-words">
      {line.split(/(\[[^\]]+\])/).map((part, j) => (/^\[.*\]$/.test(part) ? <mark key={j} className="rounded-sm bg-warning-soft px-0.5 text-warning-ink">{part}</mark> : part))}
    </p>
  ))
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(text.includes("[") ? "Copied. Fill in the highlighted parts with your own facts." : "Copied.")
  } catch {
    toast.error("Couldn't copy. Select the text and copy it yourself.")
  }
}

function Item({ item, onDone }: { item: ReviewItem; onDone: (done: boolean) => void }) {
  if (item.done) {
    return (
      <article aria-label={`Done: ${item.title}`} className={cn(card, "flex items-center gap-3 px-4 py-2.5")}>
        <CheckIcon className="size-4 shrink-0 text-brand" aria-hidden />
        <h3 className="min-w-0 flex-1 text-[13px] text-muted-foreground line-through">{item.title}</h3>
        <Button variant="ghost" size="sm" aria-label={`Undo done: ${item.title}`} onClick={() => onDone(false)}>
          Undo
        </Button>
      </article>
    )
  }
  const Source = item.source === "ai" ? SparklesIcon : ListChecksIcon
  return (
    <article aria-label={item.title} className={cn(card, "grid gap-3 p-4")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(chip, tone[item.priority])}>{label[item.priority]}</span>
        <span className={cn(chip, "border font-medium text-muted-foreground")}>{item.category}</span>
        <span className={cn("ml-auto inline-flex items-center gap-1 text-[11px] font-semibold", item.source === "ai" ? "text-brand-ink" : "text-muted-foreground")}>
          <Source className="size-3" aria-hidden />
          {item.source === "ai" ? "AI review" : "Basic check"}
        </span>
        <h3 className="w-full text-[15px] font-semibold">{item.title}</h3>
      </div>
      {item.quote ? (
        <blockquote className="border-l-2 border-border-strong pl-3 text-[13px] break-words">
          {item.quote}
          {item.where && <small className="block text-xs text-muted-foreground">{item.where}</small>}
        </blockquote>
      ) : null}
      <dl className="text-[13px]">
        <dt className="text-xs font-semibold text-muted-foreground">Why it matters</dt>
        <dd>{item.why}</dd>
      </dl>
      <div className="grid gap-1.5 rounded-lg border bg-muted p-3 text-[13px]">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          Suggested rewrite
          <Button variant="outline" size="sm" aria-label={`Copy suggested rewrite for: ${item.title}`} onClick={() => copy(item.rewrite)}>
            <CopyIcon aria-hidden /> Copy
          </Button>
        </div>
        <Rewrite text={item.rewrite} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/\[[^\]]+\]/.test(item.rewrite) && <span className="text-xs text-muted-foreground">Fill in the highlighted parts with your own facts.</span>}
        <Button variant="outline" size="sm" className="ml-auto" aria-label={`Mark as done: ${item.title}`} onClick={() => onDone(true)}>
          <CheckIcon aria-hidden /> Mark as done
        </Button>
      </div>
    </article>
  )
}

export function Results({ review, onDone }: { review: CvReview; onDone: (item: ReviewItem, done: boolean) => void }) {
  const [priority, setPriority] = React.useState<ReviewPriority | null>(null)
  const [category, setCategory] = React.useState<string | null>(null)
  const { items, skills } = review
  const count = (p: ReviewPriority) => items.filter((i) => i.priority === p).length
  const visible = items.filter((i) => (!priority || i.priority === priority) && (!category || i.category === category))
  const done = items.filter((i) => i.done).length
  const categories = [...new Set(items.map((i) => i.category))]
  const most = Math.max(1, ...skills.map((s) => s.count))

  return (
    <>
      <section aria-label="Summary" className={cn(card, "grid gap-5 p-5", review.good.length > 0 && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
        <div className="grid content-start gap-2">
          <h2 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{review.kind === "ai" ? "Summary" : "Basic checks"}</h2>
          <p className="text-sm leading-6">
            {review.kind === "basic" ? "We found these without AI. The summary and the full list need the AI review." : (review.summary ?? "Here is what we suggest, most important first.")}
          </p>
          <div aria-label="Improvements by priority" className="flex flex-wrap gap-4">
            {PRIORITIES.map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                <span className={cn(chip, tone[p])}>{label[p]}</span>
                <b className="font-mono">{count(p)}</b>
              </span>
            ))}
          </div>
        </div>
        {review.good.length > 0 && (
          <div className="grid content-start gap-2 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            <h3 className="text-sm font-semibold">What&apos;s already good</h3>
            <ul className="grid gap-2 text-[13px]">
              {review.good.map((g) => (
                <li key={g} className="flex gap-2">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                  {g}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 gap-3">
          {items.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Priority" className="inline-flex rounded-md border bg-muted p-0.5">
                {[null, ...PRIORITIES].map((p) => (
                  <button key={p ?? "all"} type="button" aria-pressed={priority === p} onClick={() => setPriority(p)} className={pressed}>
                    {p ? label[p] : "All"} <small className="font-mono">{p ? count(p) : items.length}</small>
                  </button>
                ))}
              </div>
              <select aria-label="Category" value={category ?? ""} onChange={(e) => setCategory(e.target.value || null)} className="h-8 rounded-md border bg-card px-2 text-[13px]">
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <span className="ml-auto text-xs text-muted-foreground">{done} of {items.length} done</span>
            </div>
          ) : (
            <p className={cn(card, "p-5 text-sm")}>Nothing to improve was found.</p>
          )}
          {PRIORITIES.map((p) => {
            const group = visible.filter((i) => i.priority === p)
            return (
              group.length > 0 && (
                <React.Fragment key={p}>
                  <h2 className="mt-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {label[p]} priority · {group.length} {group.length === 1 ? "item" : "items"}
                  </h2>
                  {group.map((item) => (
                    <Item key={item.id} item={item} onDone={(value) => onDone(item, value)} />
                  ))}
                </React.Fragment>
              )
            )
          })}
          {items.length > 0 && !visible.length && (
            <div className={cn(card, "grid justify-items-center gap-2 p-8")}>
              <p className="font-semibold">Nothing matches these filters</p>
              <Button variant="outline" onClick={() => { setPriority(null); setCategory(null) }}>Show all</Button>
            </div>
          )}
        </div>

        <aside aria-label="Progress and skills" className="grid gap-4 xl:sticky xl:top-20">
          <section className={cn(card, "grid gap-2 p-4")}>
            <h3 className="text-sm font-semibold">Progress</h3>
            <p className="font-mono text-2xl font-medium">
              {done} <small className="font-sans text-[13px] text-muted-foreground">of {items.length} done</small>
            </p>
            <div role="progressbar" aria-label="Improvements done" aria-valuenow={done} aria-valuemin={0} aria-valuemax={items.length} className="h-1.5 overflow-hidden rounded-full bg-track">
              <span className="block h-full bg-brand" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
            </div>
            <ul className="grid gap-1 text-[13px]">
              {PRIORITIES.filter((p) => count(p)).map((p) => (
                <li key={p} className="flex justify-between">
                  <span>{label[p]}</span>
                  <span className="font-mono text-muted-foreground">{items.filter((i) => i.priority === p && i.done).length} / {count(p)}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">Done is just for you to keep track. It doesn&apos;t change your CV.</p>
          </section>
          {skills.length > 0 && (
            <section className={cn(card, "grid gap-3 p-4")}>
              <h3 className="text-sm font-semibold">Skills your matched jobs ask for that your CV doesn&apos;t mention</h3>
              <ul className="grid gap-2 text-[13px]">
                {skills.map((s) => (
                  <li key={s.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1">
                    <span className="truncate">{s.label}</span>
                    <b className="font-mono text-xs font-medium">{s.count} jobs</b>
                    <span aria-hidden className="col-span-2 h-1.5">
                      <span className="block h-full rounded-r-sm bg-(--db-hi)" style={{ width: `${(s.count / most) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground"><b className="text-foreground">Add only what you really know.</b> If you&apos;ve used one of these, say where.</p>
            </section>
          )}
          <p className="text-xs text-muted-foreground">
            <b className="text-foreground">AI can make mistakes. Check every suggestion.</b> Items marked Basic check are simple rules we check without AI.
          </p>
        </aside>
      </div>
    </>
  )
}
