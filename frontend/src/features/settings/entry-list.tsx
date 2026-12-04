"use client"

import { ArrowUpIcon, EllipsisIcon, GraduationCapIcon, CodeIcon, PencilIcon, PlusIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react"
import * as React from "react"
import { useFieldArray, useWatch, type Path, type UseFormReturn } from "react-hook-form"

import { CompanyTile } from "@/components/shared/company-tile"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { ProfileFormValues } from "@/features/profile/schemas"
import { cn } from "@/lib/utils"
import { duration, monthsBetween } from "./profile-insights"

type Form = UseFormReturn<ProfileFormValues>
export type ListName = "workHistory" | "education" | "projects"
type Column = { key: string; label: string; wide?: boolean; multiline?: boolean; placeholder?: string }

const config: Record<ListName, { item: string; add: string; columns: Column[] }> = {
  workHistory: {
    item: "Role",
    add: "Add a role",
    columns: [
      { key: "title", label: "Job title" },
      { key: "company", label: "Company" },
      { key: "location", label: "Location", wide: true },
      { key: "start", label: "From", placeholder: "Jun 2023" },
      { key: "end", label: "To", placeholder: "Nov 2025" },
      { key: "summary", label: "Highlights", wide: true, multiline: true, placeholder: "What did you ship? One per line." },
    ],
  },
  education: {
    item: "Education",
    add: "Add education",
    columns: [
      { key: "degree", label: "Degree or course" },
      { key: "institution", label: "School or college" },
      { key: "location", label: "Place of study", wide: true },
      { key: "start", label: "Start year" },
      { key: "end", label: "End year" },
      { key: "grade", label: "Grade", wide: true },
    ],
  },
  projects: {
    item: "Project",
    add: "Add a project",
    columns: [
      { key: "name", label: "Project name", wide: true },
      { key: "technologies", label: "Technologies", wide: true, placeholder: "React, Node.js" },
      { key: "description", label: "Project details", wide: true, multiline: true, placeholder: "One point per line." },
    ],
  },
}

/** What a row shows while closed. */
function Summary({ name, entry, open }: { name: ListName; entry: Record<string, string>; open: boolean }) {
  const current = /present/i.test(entry.end ?? "")
  const dates = [entry.start, entry.end].filter(Boolean).join(" – ")
  const title = (name === "education" ? entry.degree || entry.institution : name === "projects" ? entry.name : entry.title) || `New ${config[name].item.toLowerCase()}`
  const long = name === "workHistory" ? duration(monthsBetween(entry.start ?? "", entry.end ?? "")) : ""

  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        {title}
        {name === "workHistory" && current && <span className="rounded-full bg-brand-soft px-2 text-[11px] leading-5 font-semibold text-brand-ink">● Current</span>}
      </p>
      {name === "projects" ? (
        <ul aria-label="Technologies" className="mt-1.5 flex flex-wrap gap-1">
          {(entry.technologies ?? "").split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
            <li key={t} className="rounded-[5px] border px-1.5 text-[11px] leading-5 font-medium text-muted-foreground">
              {t}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          <b className="font-medium text-foreground">{name === "education" ? entry.institution : entry.company}</b>
          {dates && ` · ${dates}`}
          {name === "workHistory" && entry.location && ` · ${entry.location}`}
          {long && <span className="font-mono text-[11px]"> · {long}</span>}
        </p>
      )}
      {name === "workHistory" && !entry.summary?.trim() && !open && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-warning-ink">
          <TriangleAlertIcon className="size-3.5" aria-hidden /> No highlights yet
        </p>
      )}
    </div>
  )
}

const PREVIEW = 3

/** The CV's own points, one per line, shown while the row is closed. */
function Highlights({ text, label }: { text: string; label: string }) {
  const [all, setAll] = React.useState(false)
  const id = React.useId()
  const points = text.split("\n").map((p) => p.trim()).filter(Boolean)
  if (!points.length) return null

  return (
    <div className="col-span-full mt-1.5 sm:col-start-2">
      <ul id={id} aria-label={`Highlights, ${label}`} className="grid list-disc gap-1 pl-4 text-[13px] leading-5 break-words marker:text-muted-foreground">
        {(all ? points : points.slice(0, PREVIEW)).map((point, i) => (
          <li key={i}>{point}</li>
        ))}
      </ul>
      {points.length > PREVIEW && (
        <Button type="button" variant="link" size="sm" className="mt-1 -ml-1 px-1" aria-expanded={all} aria-controls={id} onClick={() => setAll((v) => !v)}>
          {all ? "Show fewer" : `Show all ${points.length} points`}
        </Button>
      )}
    </div>
  )
}

type Props = { name: ListName; form: Form; openId: string | null; onOpen: (id: string | null) => void }

function Row({ name, form, index, id, openId, onOpen, onMoveUp, onRemove }: Props & { index: number; id: string; onMoveUp: () => void; onRemove: () => void }) {
  const entry = (useWatch({ control: form.control, name: `${name}.${index}` }) ?? {}) as Record<string, string>
  const { item, columns } = config[name]
  const errors = (form.formState.errors[name] as Record<string, { message?: string }>[] | undefined)?.[index]
  const open = openId === id || Boolean(errors)
  const field = (key: string) => `${name}.${index}.${key}` as Path<ProfileFormValues>
  const label = entry.title || entry.degree || entry.name || `${item} ${index + 1}`
  const current = /present/i.test(entry.end ?? "")
  const Icon = name === "education" ? GraduationCapIcon : CodeIcon

  return (
    <div role="group" aria-label={`${item} ${index + 1}`} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 border-t px-4 py-3.5 first:border-t-0", open && "bg-muted/50")}>
      {name === "workHistory" ? (
        <CompanyTile name={entry.company || "?"} />
      ) : (
        <span aria-hidden className="grid size-[42px] place-items-center rounded-md border bg-muted">
          <Icon className="size-[18px]" />
        </span>
      )}
      <Summary name={name} entry={entry} open={open} />
      <div className="flex items-center gap-0.5">
        <Button type="button" variant="ghost" size="sm" aria-expanded={open} aria-label={`${open ? "Close" : "Edit"} ${label}`} onClick={() => onOpen(open ? null : id)}>
          {!open && <PencilIcon aria-hidden />}
          {open ? "Done" : "Edit"}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`More actions for ${item.toLowerCase()} ${index + 1}`}>
              <EllipsisIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem disabled={index === 0} onSelect={onMoveUp}>
              <ArrowUpIcon aria-hidden /> Move up
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onRemove}>
              <Trash2Icon aria-hidden /> Delete {item.toLowerCase()}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {!open && name !== "education" && <Highlights text={(name === "projects" ? entry.description : entry.summary) ?? ""} label={label} />}

      {/* Hidden, not removed: the fields stay part of the form. */}
      <div hidden={!open} className="col-span-full mt-2.5 border-t border-dashed pt-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          {columns.map((column) => {
            const Control = column.multiline ? Textarea : Input
            const error = errors?.[column.key]?.message
            return (
              <Field key={column.key} data-invalid={Boolean(error)} className={cn(column.wide && "sm:col-span-2")}>
                <FieldLabel htmlFor={field(column.key)}>{column.label}</FieldLabel>
                <Control id={field(column.key)} placeholder={column.placeholder} className="bg-card" aria-invalid={Boolean(error)} readOnly={column.key === "end" && name === "workHistory" && current} {...form.register(field(column.key))} />
                {error && <FieldError>{error}</FieldError>}
              </Field>
            )
          })}
          {name === "workHistory" && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox id={`${id}-current`} checked={current} onCheckedChange={(v) => form.setValue(field("end"), v === true ? "Present" : "", { shouldDirty: true })} />
              <Label htmlFor={`${id}-current`} className="font-normal">
                I work here now
              </Label>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function EntryList({ name, form, openId, onOpen }: Props) {
  const list = useFieldArray({ control: form.control, name })
  const { add, columns } = config[name]
  const opening = React.useRef(false)

  // A new entry opens for editing, once it has its id.
  React.useEffect(() => {
    if (!opening.current) return
    opening.current = false
    const added = name === "workHistory" ? list.fields[0] : list.fields.at(-1)
    if (added) onOpen(added.id)
  }, [list.fields, name, onOpen])

  const blank = () => Object.fromEntries(columns.map((c) => [c.key, ""])) as never

  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
      {list.fields.map((entry, i) => (
        <Row key={entry.id} id={entry.id} index={i} name={name} form={form} openId={openId} onOpen={onOpen} onMoveUp={() => list.move(i, i - 1)} onRemove={() => list.remove(i)} />
      ))}
      <button
        type="button"
        className="flex h-11 w-full items-center justify-center gap-1.5 border-t border-dashed text-[13px] font-medium text-muted-foreground first:border-t-0 hover:bg-accent hover:text-foreground"
        onClick={() => {
          opening.current = true
          // Roles are listed newest first.
          if (name === "workHistory") list.prepend(blank())
          else list.append(blank())
        }}
      >
        <PlusIcon className="size-4" aria-hidden /> {add}
      </button>
    </div>
  )
}
