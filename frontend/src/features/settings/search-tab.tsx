"use client"

import { CheckIcon } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ChipField } from "@/features/profile/chip-field"
import { LocationFields } from "@/features/profile/location-fields"
import { MAX_TITLES, type PreferencesFormValues } from "@/features/profile/schemas"
import { SearchPlan } from "@/features/profile/search-plan"
import { AiTitles } from "@/features/profile/smart-suggestions"
import { TitleField } from "@/features/profile/title-field"
import type { WorkMode } from "@/lib/api/types"
import { workModeLabel } from "@/lib/format"
import { Section } from "./section"

const notices = [
  ["immediate", "Immediate"],
  ["15", "15 days"],
  ["30", "30 days"],
  ["60", "60 days"],
  ["90", "90 days"],
] as const

const pressed = "gap-1.5 data-[state=on]:bg-brand-soft data-[state=on]:text-brand-ink"

export function SearchTab({ form }: { form: UseFormReturn<PreferencesFormValues> }) {
  const errors = form.formState.errors
  const experienceError = errors.minExperience ?? errors.maxExperience

  return (
    <>
      <Section id="search" title="What to search for" help="We search for these titles and hide anything matching an excluded word.">
        <div className="grid gap-2">
          <TitleField control={form.control} name="titles" id="search-titles" label="Job titles to search for" max={MAX_TITLES} help={`Up to ${MAX_TITLES}. Short, common titles find more jobs.`} />
          <AiTitles form={form} />
        </div>
        <ChipField control={form.control} name="excludeWords" label="Words to exclude" placeholder="Add a word" exclude help="Matched in the title and description." />
      </Section>

      <Section id="where" title="Where and how" help="Cities and work modes you would accept.">
        <LocationFields control={form.control} />
        <Controller
          control={form.control}
          name="workModes"
          render={({ field }) => (
            <Field>
              <FieldLabel id="work-mode-label">Work mode</FieldLabel>
              <ToggleGroup type="multiple" variant="outline" aria-labelledby="work-mode-label" value={field.value} onValueChange={field.onChange}>
                {(Object.keys(workModeLabel) as WorkMode[]).map((mode) => (
                  <ToggleGroupItem key={mode} value={mode} className={pressed}>
                    {field.value.includes(mode) && <CheckIcon aria-hidden />}
                    {workModeLabel[mode]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
          )}
        />
        <SearchPlan control={form.control} />
      </Section>

      <Section id="level" title="Level and availability" help="Used to rank jobs, not to hide them.">
        <Field>
          <FieldLabel>Experience range (years)</FieldLabel>
          <div className="flex items-center gap-2.5">
            <Input aria-label="Minimum years" inputMode="numeric" className="w-24" aria-invalid={Boolean(errors.minExperience)} {...form.register("minExperience")} />
            <span className="text-muted-foreground">to</span>
            <Input aria-label="Maximum years" inputMode="numeric" className="w-24" aria-invalid={Boolean(errors.maxExperience)} {...form.register("maxExperience")} />
          </div>
          {experienceError && <FieldError>{experienceError.message}</FieldError>}
        </Field>
        <Controller
          control={form.control}
          name="noticePeriod"
          render={({ field }) => (
            <Field>
              <FieldLabel id="notice-label">Notice period</FieldLabel>
              <ToggleGroup type="single" variant="outline" className="flex-wrap" aria-labelledby="notice-label" value={field.value} onValueChange={field.onChange}>
                {notices.map(([value, label]) => (
                  <ToggleGroupItem key={value} value={value} className={pressed}>
                    {field.value === value && <CheckIcon aria-hidden />}
                    {label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription>Saved for your reference. Job listings don&apos;t state it, so it doesn&apos;t change matching.</FieldDescription>
            </Field>
          )}
        />
      </Section>
    </>
  )
}
