"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react"
import * as React from "react"
import { Controller, type Control } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { searchCities } from "@/lib/api/endpoints"
import { cn } from "@/lib/utils"
import type { PreferencesFormValues } from "./schemas"

function CityPicker({ value, onChange, invalid }: { value: string[]; onChange: (v: string[]) => void; invalid: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [term, setTerm] = React.useState("")
  React.useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 200)
    return () => clearTimeout(timer)
  }, [query])
  const cities = useQuery({ queryKey: ["cities", term], queryFn: () => searchCities(term), enabled: open, placeholderData: keepPreviousData, staleTime: Infinity })

  const has = (name: string) => value.some((v) => v.toLowerCase() === name.toLowerCase())
  const toggle = (name: string) => onChange(has(name) ? value.filter((v) => v.toLowerCase() !== name.toLowerCase()) : [...value, name])

  return (
    <div className="grid gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id="city" type="button" variant="outline" role="combobox" aria-expanded={open} aria-invalid={invalid} className="w-full justify-between font-normal text-muted-foreground">
            {value.length ? "Add another city" : "Select a city"}
            <ChevronsUpDownIcon aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
          {/* The server filters, so cmdk must not filter again. */}
          <Command shouldFilter={false}>
            <CommandInput placeholder="Type a city name" value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandEmpty>{cities.isError ? "Couldn't load cities. Try again." : cities.isPending ? "Searching…" : "No city found."}</CommandEmpty>
              <CommandGroup>
                {cities.data?.map((city) => (
                  <CommandItem key={`${city.name}-${city.state}`} value={`${city.name}-${city.state}`} onSelect={() => toggle(city.name)}>
                    <CheckIcon className={cn(!has(city.name) && "invisible")} aria-hidden />
                    <span className="flex-1">{city.name}</span>
                    {has(city.name) && <span className="sr-only">selected</span>}
                    <span className="text-xs text-muted-foreground">{city.state}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <ul aria-label="Selected cities" className="flex flex-wrap gap-1.5">
          {value.map((name) => (
            <li key={name} className="inline-flex h-[26px] items-center gap-0.5 rounded-sm border bg-muted pr-0.5 pl-2 text-[13px] font-medium">
              {name}
              <button type="button" aria-label={`Remove ${name}`} className="grid size-[22px] place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => toggle(name)}>
                <XIcon className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function LocationFields({ control }: { control: Control<PreferencesFormValues> }) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor="country">Country</FieldLabel>
        {/* Fixed for now: the search runs in India only. */}
        <Select value="IN" disabled>
          <SelectTrigger id="country" className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="IN">India</SelectItem>
          </SelectContent>
        </Select>
        <FieldDescription>Job search currently covers India only.</FieldDescription>
      </Field>
      <Controller
        control={control}
        name="locations"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="city">City</FieldLabel>
            <CityPicker value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
            {fieldState.error ? (
              <FieldError>{fieldState.error.message}</FieldError>
            ) : (
              <FieldDescription>Each city and job title pair uses one job search. City data from GeoNames (CC BY 4.0).</FieldDescription>
            )}
          </Field>
        )}
      />
    </>
  )
}
