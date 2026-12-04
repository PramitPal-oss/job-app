"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { CheckIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"

import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { workModeLabel } from "@/lib/format"
import type { WorkMode } from "@/lib/api/types"
import { ChipField } from "./chip-field"
import { AiTitles, SkillHints } from "./smart-suggestions"
import { LocationFields } from "./location-fields"
import { SearchPlan } from "./search-plan"
import { TitleField } from "./title-field"
import { MAX_TITLES, preferencesFormSchema, type PreferencesFormValues } from "./schemas"

type Props = {
  defaultValues: PreferencesFormValues
  onSubmit: (values: PreferencesFormValues) => void
  footer: React.ReactNode
}

export function PreferencesForm({ defaultValues, onSubmit, footer }: Props) {
  const form = useForm({ resolver: zodResolver(preferencesFormSchema), defaultValues })
  const errors = form.formState.errors
  const experienceError = errors.minExperience ?? errors.maxExperience

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <Card>
        <CardContent>
          <FieldGroup>
            <div className="grid gap-2">
              <TitleField control={form.control} name="titles" id="search-titles" label="Job titles to search for" max={MAX_TITLES} help={`Up to ${MAX_TITLES}. Short, common titles find more jobs.`} />
              <AiTitles form={form} />
            </div>
            <div className="grid gap-2">
              <ChipField control={form.control} name="skills" label="Skills to match" placeholder="Add a skill" help="Pre-filled from your profile. Remove any you don't want to be matched on." />
              <SkillHints form={form} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FieldSet>
                <FieldLegend variant="label">Experience (years)</FieldLegend>
                <div className="flex items-center gap-2">
                  <Input aria-label="Minimum years" inputMode="numeric" className="w-24" aria-invalid={Boolean(errors.minExperience)} {...form.register("minExperience")} />
                  <span className="text-muted-foreground">to</span>
                  <Input aria-label="Maximum years" inputMode="numeric" className="w-24" aria-invalid={Boolean(errors.maxExperience)} {...form.register("maxExperience")} />
                </div>
                {experienceError && <FieldError>{experienceError.message}</FieldError>}
              </FieldSet>
              <Controller
                control={form.control}
                name="workModes"
                render={({ field }) => (
                  <Field>
                    <FieldLabel id="work-mode-label">Work mode</FieldLabel>
                    <ToggleGroup type="multiple" variant="outline" aria-labelledby="work-mode-label" value={field.value} onValueChange={field.onChange}>
                      {(Object.keys(workModeLabel) as WorkMode[]).map((mode) => (
                        <ToggleGroupItem key={mode} value={mode} className="gap-1.5 data-[state=on]:bg-brand-soft data-[state=on]:text-brand-ink">
                          {field.value.includes(mode) && <CheckIcon aria-hidden />}
                          {workModeLabel[mode]}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </Field>
                )}
              />
            </div>
            <LocationFields control={form.control} />
            <SearchPlan control={form.control} />
            <ChipField control={form.control} name="excludeWords" label="Words to exclude" placeholder="Add a word" exclude help="Jobs with these words in the title or description are hidden." />
          </FieldGroup>
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">{footer}</div>
    </form>
  )
}
