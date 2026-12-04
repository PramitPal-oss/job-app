"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { XIcon } from "lucide-react"
import * as React from "react"
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { suggestTitles } from "@/lib/api/endpoints"
import { cn } from "@/lib/utils"

type Props = { id: string; value: string[]; onChange: (v: string[]) => void; invalid: boolean; max: number }

/** A combobox with chips: pick a suggestion or type any title and press Enter. */
function TitleInput({ id, value, onChange, invalid, max }: Props) {
  const [draft, setDraft] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const listId = React.useId()
  const term = React.useDeferredValue(draft.trim())
  const suggestions = useQuery({ queryKey: ["title-suggestions", term], queryFn: () => suggestTitles(term), enabled: open, placeholderData: keepPreviousData, staleTime: 60_000 })

  const taken = new Set(value.map((v) => v.toLowerCase()))
  const options = (suggestions.data ?? []).filter((s) => !taken.has(s.title.toLowerCase()))
  const full = value.length >= max
  const showList = open && !full && options.length > 0

  function add(raw: string) {
    const title = raw.trim()
    if (title && !taken.has(title.toLowerCase()) && !full) {
      onChange([...value, title])
      // At the limit the input is removed, so it never fires blur: close the list here.
      if (value.length + 1 >= max) setOpen(false)
    }
    setDraft("")
    setActive(-1)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      setOpen(true)
      if (options.length) setActive((i) => (i + (e.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + options.length) % options.length)
    } else if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      add(showList && active >= 0 && options[active] ? options[active].title : draft)
    } else if (e.key === "Escape" && showList) {
      e.preventDefault()
      setOpen(false)
    } else if (e.key === "Backspace" && !draft) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="relative">
      <div
        className={cn(
          "flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-1.5 py-1 shadow-xs has-[input:focus-visible]:border-ring has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-ring",
          invalid && "border-destructive"
        )}
      >
        {value.map((title) => (
          <span key={title} className="inline-flex min-h-[26px] items-center gap-0.5 rounded-sm border bg-muted pr-0.5 pl-2 text-[13px] font-medium">
            {title}
            <button type="button" aria-label={`Remove ${title}`} className="grid size-[22px] place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => onChange(value.filter((v) => v !== title))}>
              <XIcon className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        {full ? (
          <span className="px-1 text-xs text-muted-foreground">
            {value.length} of {max} titles. Remove one to add another.
          </span>
        ) : (
          <input
            id={id}
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            aria-invalid={invalid || undefined}
            autoComplete="off"
            placeholder="Type or pick a title"
            value={draft}
            className="h-[26px] min-w-40 flex-1 bg-transparent px-1 text-base outline-hidden focus-visible:outline-none md:text-sm"
            onChange={(e) => {
              setDraft(e.target.value)
              setActive(-1)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onBlur={() => {
              setOpen(false)
              add(draft)
            }}
            onKeyDown={onKeyDown}
          />
        )}
      </div>
      <ul id={listId} role="listbox" aria-label="Suggested job titles" hidden={!showList} className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-lg">
        {showList &&
          options.map((option, i) => (
            <li
              key={option.title}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={cn("flex min-h-8 cursor-pointer items-center gap-3 rounded-sm px-2 text-sm", i === active && "bg-accent ring-2 ring-ring ring-inset")}
              // Keeps focus in the input, so blur doesn't add the half-typed text.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => add(option.title)}
            >
              <span className="flex-1">{option.title}</span>
              {option.count > 0 && <span className="text-xs text-muted-foreground">in {option.count} of your jobs</span>}
            </li>
          ))}
      </ul>
    </div>
  )
}

type FieldProps<T extends FieldValues> = {
  control: Control<T>
  name: Path<T>
  id: string
  label: string
  help: string
  max: number
}

export function TitleField<T extends FieldValues>({ control, name, id, label, help, max }: FieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <TitleInput id={id} max={max} value={field.value as string[]} onChange={field.onChange} invalid={fieldState.invalid} />
          {fieldState.error ? (
            <FieldError>{fieldState.error.message}</FieldError>
          ) : (
            <FieldDescription>{help}</FieldDescription>
          )}
        </Field>
      )}
    />
  )
}
