"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/** Shown on hover and keyboard focus; the same words are the mark's accessible name. */
function Tip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute z-20 hidden rounded-md bg-foreground px-2 py-1.5 text-xs leading-4 whitespace-nowrap text-background group-hover/mark:block group-focus-visible/mark:block", className)}>
      {children}
    </span>
  )
}

const mark = "group/mark relative rounded-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"

type PanelProps = {
  title: string
  hint: string
  footer?: React.ReactNode
  className?: string
  /** With a table, the panel gets a Chart / Table switch. */
  table?: { head: [string, string]; rows: [string, number][] }
  children: React.ReactNode
}

export function Panel({ title, hint, footer, className, table, children }: PanelProps) {
  const [view, setView] = React.useState<"Chart" | "Table">("Chart")
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col rounded-xl border bg-card shadow-sm", className)}>
      <div className="flex items-start gap-3 px-[18px] pt-4 pb-1.5">
        <div className="min-w-0">
          <h2 className="text-sm leading-5 font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
        </div>
        {table && (
          <div role="group" aria-label={`View ${title} as`} className="ml-auto inline-flex rounded-md border bg-muted p-0.5">
            {(["Chart", "Table"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className="h-6 rounded-[5px] px-2 text-xs font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs">
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 px-[18px] pt-2.5 pb-4">
        {table && view === "Table" ? (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-[11px] tracking-wider text-muted-foreground uppercase">
                <th scope="col" className="border-b p-2 text-left font-semibold">{table.head[0]}</th>
                <th scope="col" className="border-b p-2 text-right font-semibold">{table.head[1]}</th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map(([label, value]) => (
                <tr key={label} className="border-b last:border-0">
                  <td className="px-2 py-1.5">{label}</td>
                  <td className="px-2 py-1.5 text-right font-mono">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          children
        )}
      </div>
      {footer && <p className="border-t px-[18px] py-2.5 text-xs text-muted-foreground">{footer}</p>}
    </section>
  )
}

/** A round top of the axis, so the middle tick is a whole number. */
export function niceMax(max: number) {
  if (max <= 4) return 4
  return [10, 20, 40, 50, 100, 200].find((s) => max <= s) ?? Math.ceil(max / 100) * 100
}

type ColumnProps = { labels: string[]; values: number[]; unit: [one: string, many: string]; empty: string }

/** Weekly columns. The current week is the strong colour; earlier weeks are lighter. */
export function Columns({ labels, values, unit, empty }: ColumnProps) {
  const max = niceMax(Math.max(...values, 1))
  const peak = Math.max(...values)
  const height = (v: number) => `calc((100% - 18px) * ${v / max})`
  return (
    <div>
      <div className="grid h-[180px] grid-cols-[34px_minmax(0,1fr)]">
        <div aria-hidden className="relative">
          {[0, max / 2, max].map((v) => (
            <span key={v} className="absolute right-2 translate-y-1/2 font-mono text-[11px] text-muted-foreground" style={{ bottom: height(v) }}>
              {v}
            </span>
          ))}
        </div>
        <div className="relative border-b border-border-strong">
          {[max / 2, max].map((v) => (
            <span key={v} aria-hidden className="absolute inset-x-0 border-t border-dashed" style={{ bottom: height(v) }} />
          ))}
          <ul className="absolute inset-0 flex items-end gap-1 px-1 sm:gap-2.5 sm:px-1.5">
            {values.map((v, i) => {
              const text = `${v} ${v === 1 ? unit[0] : unit[1]}`
              return (
                <li key={labels[i]} tabIndex={0} aria-label={`Week of ${labels[i]}: ${text}`} className={cn(mark, "flex h-full flex-1 flex-col items-center justify-end")}>
                  <Tip className="bottom-full">
                    Week of {labels[i]} · <b className="font-mono font-medium">{text}</b>
                  </Tip>
                  {v > 0 && (i === values.length - 1 || v === peak) && <span aria-hidden className="mb-1 font-mono text-[11px] leading-[14px]">{v}</span>}
                  <span aria-hidden className={cn("w-full max-w-9", v === 0 ? "h-0.5 bg-border-strong" : cn("rounded-t-sm", i === values.length - 1 ? "bg-(--db-hi)" : "bg-(--db-mid)"))} style={v ? { height: height(v) } : undefined} />
                </li>
              )
            })}
          </ul>
          {values.filter((v) => v > 0).length < 2 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center">
              <p className="rounded-lg bg-card/90 px-3.5 py-2.5 text-xs text-muted-foreground">
                <strong className="block text-[13px] text-foreground">Not enough weeks yet</strong>
                {empty}
              </p>
            </div>
          )}
        </div>
      </div>
      <div aria-hidden className="mt-1.5 grid grid-cols-[34px_minmax(0,1fr)]">
        <span />
        <div className="flex gap-1 px-1 sm:gap-2.5 sm:px-1.5">
          {labels.map((l) => (
            <span key={l} className="min-w-0 flex-1 text-center text-[10px] leading-[14px] text-muted-foreground sm:text-[11px]">
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Bars({ rows, unit, empty }: { rows: { label: string; count: number }[]; unit: string; empty: string }) {
  if (!rows.length) return <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>
  const max = Math.max(...rows.map((r) => r.count))
  return (
    <ul className="grid gap-2">
      {rows.map((r) => (
        <li key={r.label} tabIndex={0} aria-label={`${r.label}: ${r.count} ${unit}`} className={cn(mark, "grid grid-cols-[112px_minmax(0,1fr)_32px] items-center gap-2.5 py-0.5")}>
          <span aria-hidden className="truncate text-[13px]">{r.label}</span>
          <span aria-hidden className="h-3.5">
            <span className="block h-full rounded-r-sm bg-(--db-hi)" style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }} />
          </span>
          <span aria-hidden className="text-right font-mono text-xs">{r.count}</span>
          <Tip className="right-11 bottom-full">
            {r.label} · <b className="font-mono font-medium">{r.count} {unit}</b>
          </Tip>
        </li>
      ))}
    </ul>
  )
}

/** Three ordered bands, so one hue from light to strong. */
export function Spread({ bands, total }: { bands: { name: string; hint: string; count: number }[]; total: number }) {
  const max = Math.max(...bands.map((b) => b.count), 1)
  const fill = ["bg-(--db-lo)", "bg-(--db-mid)", "bg-(--db-hi)"]
  return (
    <div>
      <ul className="grid h-[150px] grid-cols-3 gap-3 border-b border-border-strong px-1">
        {bands.map((b, i) => (
          <li key={b.name} tabIndex={0} aria-label={`${b.name}: ${b.count} jobs`} className={cn(mark, "flex h-full flex-col items-center justify-end")}>
            <Tip className="bottom-full">
              {b.name} · <b className="font-mono font-medium">{b.count} jobs · {total ? Math.round((b.count / total) * 100) : 0}%</b>
            </Tip>
            <span aria-hidden className="mb-1 font-mono text-[13px]">{b.count}</span>
            <span aria-hidden className={cn("w-full max-w-16 rounded-t-sm", fill[i])} style={{ height: `calc((100% - 22px) * ${b.count / max})` }} />
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-1.5 grid grid-cols-3 gap-3 text-center text-xs text-muted-foreground">
        {bands.map((b) => (
          <span key={b.name}>
            <b className="block font-medium text-foreground">{b.name}</b>
            {b.hint}
          </span>
        ))}
      </div>
    </div>
  )
}
