"use client"

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form"

import { ChipInput } from "@/components/shared/chip-input"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"

type Props<T extends FieldValues> = {
  control: Control<T>
  name: Path<T>
  label: string
  placeholder: string
  help?: string
  exclude?: boolean
}

export function ChipField<T extends FieldValues>({ control, name, label, placeholder, help, exclude }: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const note = `${name}-note`
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            <ChipInput
              id={name}
              value={field.value as string[]}
              onChange={field.onChange}
              placeholder={placeholder}
              exclude={exclude}
              invalid={fieldState.invalid}
              describedBy={fieldState.error || help ? note : undefined}
            />
            {fieldState.error ? (
              <FieldError id={note}>{fieldState.error.message}</FieldError>
            ) : (
              help && <FieldDescription id={note}>{help}</FieldDescription>
            )}
          </Field>
        )
      }}
    />
  )
}
