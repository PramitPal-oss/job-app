"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { useFieldArray, useForm, type FieldErrors, type UseFormRegister, type Path } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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

function Entries({ name, form }: { name: SectionName; form: ReturnType<typeof useForm<ProfileFormValues>> }) {
  const { legend, item, add, empty, columns } = sections[name]
  const list = useFieldArray({ control: form.control, name })
  const errors = (form.formState.errors as FieldErrors<Record<SectionName, Record<string, string>[]>>)[name]
  const blank = Object.fromEntries((columns as Column[]).map((c) => [c.key, ""])) as never

  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {list.fields.length === 0 && <p className="text-[13px] text-muted-foreground">{empty}</p>}
      {list.fields.map((entry, i) => (
        <div key={entry.id} role="group" aria-label={`${item} ${i + 1}`} className="grid grid-cols-2 gap-4 rounded-lg border bg-background p-4">
          <div className="col-span-2 flex items-center justify-between border-b pb-2">
            <span className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              {item} {i + 1}
            </span>
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" aria-label={`Remove ${item.toLowerCase()} ${i + 1}`} onClick={() => list.remove(i)}>
              <Trash2Icon aria-hidden /> Remove
            </Button>
          </div>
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
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => list.append(blank)}>
        <PlusIcon aria-hidden /> {add}
      </Button>
    </FieldSet>
  )
}

export function ProfileForm({ defaultValues, onSubmit, footer }: Props) {
  const form = useForm({ resolver: zodResolver(profileFormSchema), defaultValues })
  const errors = form.formState.errors

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <Card>
        <CardContent>
          <FieldGroup>
            <Row register={form.register} name="summary" label="Profile summary" multiline error={errors.summary} />
            <ChipField control={form.control} name="skills" label="Skills" placeholder="Add a skill and press Enter" />
            <Row register={form.register} name="yearsExperience" label="Years of experience" error={errors.yearsExperience} />
            <TitleField control={form.control} name="titles" id="profile-titles" label="Job titles" max={20} help="Titles that describe you. The ones to search for are set in Job preferences." />
            <Entries name="workHistory" form={form} />
            <Entries name="education" form={form} />
            <Entries name="projects" form={form} />
          </FieldGroup>
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">{footer}</div>
    </form>
  )
}
