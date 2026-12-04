"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDownIcon, PlusIcon, Trash2Icon } from "lucide-react"
import * as React from "react"
import { useFieldArray, useForm, useWatch, type FieldErrors, type UseFormRegister, type Path } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { ChipField } from "./chip-field"
import { TitleField } from "./title-field"
import { profileFormSchema, type ProfileFormValues } from "./schemas"

type Props = {
  defaultValues: ProfileFormValues
  onSubmit: (values: ProfileFormValues) => void
  footer: React.ReactNode
}

type Register = UseFormRegister<ProfileFormValues>

type RowProps = {
  register: Register
  name: Path<ProfileFormValues>
  label: string
  error?: { message?: string }
  multiline?: boolean
  help?: string
}

/** One labelled field on its own line, so long names are never squeezed. */
function Row({ register, name, label, error, multiline, help }: RowProps) {
  const Control = multiline ? Textarea : Input
  const note = `${name}-note`
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Control
        id={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error || help ? note : undefined}
        className={multiline ? "min-h-24 bg-card leading-6" : "bg-card"}
        {...register(name)}
      />
      {error ? <FieldError id={note}>{error.message}</FieldError> : help && <FieldDescription id={note}>{help}</FieldDescription>}
    </Field>
  )
}

type Column = { key: string; label: string; multiline?: boolean; half?: boolean; help?: string }

const sections = {
  workHistory: {
    legend: "Work history",
    item: "Role",
    add: "Add a role",
    empty: "No roles yet. Add the jobs you have held, newest first.",
    columns: [
      { key: "title", label: "Job title" },
      { key: "company", label: "Company" },
      { key: "location", label: "Location" },
      { key: "start", label: "From", half: true },
      { key: "end", label: "To", half: true },
      { key: "summary", label: "What you did", multiline: true, help: "One point per line." },
    ],
  },
  education: {
    legend: "Education",
    item: "Education",
    add: "Add education",
    empty: "No education added yet.",
    columns: [
      { key: "institution", label: "School or college" },
      { key: "degree", label: "Degree or course" },
      { key: "location", label: "Place of study" },
      { key: "start", label: "Start year", half: true },
      { key: "end", label: "End year", half: true },
      { key: "grade", label: "Grade" },
    ],
  },
  projects: {
    legend: "Projects",
    item: "Project",
    add: "Add a project",
    empty: "No projects added yet.",
    columns: [
      { key: "name", label: "Project name" },
      { key: "technologies", label: "Technologies" },
      { key: "description", label: "Project details", multiline: true, help: "One point per line." },
    ],
  },
} satisfies Record<string, { legend: string; item: string; add: string; empty: string; columns: Column[] }>

type SectionName = keyof typeof sections

type FormApi = ReturnType<typeof useForm<ProfileFormValues>>

/** What a closed row says: the entry's name, then the organisation and dates. */
function Heading({ name, index, form, fallback }: { name: SectionName; index: number; form: FormApi; fallback: string }) {
  const entry = (useWatch({ control: form.control, name: `${name}.${index}` }) ?? {}) as Record<string, string>
  const title = entry.title || entry.institution || entry.name || fallback
  const detail = [entry.company || entry.degree || entry.technologies, [entry.start, entry.end].filter(Boolean).join(" – ")].filter(Boolean).join(" · ")
  return (
    <span className="grid min-w-0 flex-1 text-left">
      <span className="truncate font-medium">{title}</span>
      {detail && <span className="truncate text-[13px] text-muted-foreground">{detail}</span>}
    </span>
  )
}

function Entries({ name, form }: { name: SectionName; form: FormApi }) {
  const { legend, item, add, empty, columns } = sections[name]
  const list = useFieldArray({ control: form.control, name })
  const errors = (form.formState.errors as FieldErrors<Record<SectionName, Record<string, string>[]>>)[name]
  const blank = Object.fromEntries((columns as Column[]).map((c) => [c.key, ""])) as never
  // Rows start open, so everything the AI read gets checked.
  const [toggled, setToggled] = React.useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setToggled((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{legend}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {list.fields.length === 0 && <p className="text-[13px] text-muted-foreground">{empty}</p>}
        {list.fields.map((entry, i) => {
          // A row with a mistake always opens, so the message can be seen.
          const open = Boolean(errors?.[i]) || !toggled.has(entry.id)
          const body = `${name}-${entry.id}`
          return (
            <div key={entry.id} role="group" aria-label={`${item} ${i + 1}`} className="overflow-hidden rounded-lg border">
              <div className="flex items-center gap-2 pr-2">
                <button type="button" aria-expanded={open} aria-controls={body} onClick={() => toggle(entry.id)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2 hover:bg-accent">
                  <ChevronDownIcon aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
                  <Heading name={name} index={i} form={form} fallback={`${item} ${i + 1}`} />
                </button>
                <Button type="button" variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`Remove ${item.toLowerCase()} ${i + 1}`} onClick={() => list.remove(i)}>
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
              {/* Hidden, not removed: the fields keep their values and stay part of the form. */}
              <div id={body} hidden={!open} className="border-t bg-background p-4">
                <div className="grid grid-cols-2 gap-4">
                  {(columns as Column[]).map((column) => (
                    <div key={column.key} className={column.half ? "col-span-1" : "col-span-2"}>
                      <Row
                        register={form.register}
                        name={`${name}.${i}.${column.key}` as Path<ProfileFormValues>}
                        label={column.label}
                        multiline={column.multiline}
                        help={column.help}
                        error={errors?.[i]?.[column.key]}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-dashed"
          onClick={() => list.append(blank)}
        >
          <PlusIcon aria-hidden /> {add}
        </Button>
      </CardContent>
    </Card>
  )
}

export function ProfileForm({ defaultValues, onSubmit, footer }: Props) {
  const form = useForm({ resolver: zodResolver(profileFormSchema), defaultValues })
  const errors = form.formState.errors

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <h3>About you</h3>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Row register={form.register} name="summary" label="Profile summary" multiline error={errors.summary} />
            <ChipField control={form.control} name="skills" label="Skills" placeholder="Add a skill and press Enter" />
            <Row register={form.register} name="yearsExperience" label="Years of experience" error={errors.yearsExperience} />
            <TitleField control={form.control} name="titles" id="profile-titles" label="Job titles" max={20} help="Titles that describe you. The ones to search for are set in Job preferences." />
          </FieldGroup>
        </CardContent>
      </Card>
      <Entries name="workHistory" form={form} />
      <Entries name="education" form={form} />
      <Entries name="projects" form={form} />
      <div className="flex flex-wrap items-center justify-end gap-3">{footer}</div>
    </form>
  )
}
