"use client"

import { SearchIcon, StarIcon, XIcon } from "lucide-react"
import * as React from "react"
import { useWatch, type UseFormReturn } from "react-hook-form"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import type { ProfileFormValues } from "@/features/profile/schemas"
import { SkillHints } from "@/features/profile/smart-suggestions"
import { cn } from "@/lib/utils"
import { groupSkills } from "./profile-insights"
import { Section } from "./section"

const MAX_TOP = 5
const iconButton = "grid size-6 place-items-center rounded-[5px] text-muted-foreground hover:bg-accent hover:text-foreground"

export function SkillsSection({ form }: { form: UseFormReturn<ProfileFormValues> }) {
  const [skills, topSkills] = useWatch({ control: form.control, name: ["skills", "topSkills"] })
  const [draft, setDraft] = React.useState("")
  const [warning, setWarning] = React.useState("")
  const set = (name: "skills" | "topSkills", value: string[]) => form.setValue(name, value, { shouldDirty: true, shouldValidate: true })
  const top = topSkills.filter((t) => skills.includes(t))

  function add(raw: string) {
    const skill = raw.trim().slice(0, 60)
    if (!skill) return
    setDraft("")
    if (skills.some((s) => s.toLowerCase() === skill.toLowerCase())) return setWarning(`"${skill}" is already in your skills.`)
    setWarning("")
    set("skills", [...skills, skill])
  }
  function star(skill: string) {
    if (top.includes(skill)) return set("topSkills", top.filter((t) => t !== skill))
    if (top.length >= MAX_TOP) return setWarning(`You can star ${MAX_TOP} top skills. Unstar one first.`)
    setWarning("")
    set("topSkills", [...top, skill])
  }
  function remove(skill: string) {
    set("topSkills", top.filter((t) => t !== skill))
    set("skills", skills.filter((s) => s !== skill))
  }

  const error = form.formState.errors.skills?.message

  return (
    <Section id="skills" title="Skills" help="Star up to five top skills. They count double when we score a job against your profile." stat={[skills.length, "skills"]}>
      <div className="grid gap-2.5 rounded-lg bg-brand-soft p-3.5">
        <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-brand-ink uppercase">
          Top skills <span className="font-mono font-medium tracking-normal">{top.length} / {MAX_TOP}</span>
        </div>
        <ul aria-label="Top skills" className="flex flex-wrap gap-2">
          {top.map((skill) => (
            <li key={skill} className="inline-flex h-[30px] items-center gap-1.5 rounded-md border bg-card pr-1 pl-1 text-[13px] font-semibold shadow-xs">
              <button type="button" aria-label={`Unstar ${skill}`} aria-pressed className={cn(iconButton, "text-brand")} onClick={() => star(skill)}>
                <StarIcon className="size-3.5 fill-current" aria-hidden />
              </button>
              <span className="pr-1.5">{skill}</span>
            </li>
          ))}
          {Array.from({ length: MAX_TOP - top.length }, (_, i) => (
            <li key={i} aria-hidden className="inline-flex h-[30px] items-center rounded-md border border-dashed border-brand px-3 text-xs font-medium text-brand-ink">
              Star a skill below
            </li>
          ))}
        </ul>
      </div>

      <p role="status" className={cn("text-xs font-medium text-warning-ink", !warning && "sr-only")}>
        {warning}
      </p>

      <InputGroup className="bg-card">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Add a skill"
          placeholder="Add a skill, e.g. GraphQL"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== ",") return
            e.preventDefault()
            add(draft)
          }}
          onBlur={() => add(draft)}
        />
        <InputGroupAddon align="inline-end">
          <Kbd>↵</Kbd>
        </InputGroupAddon>
      </InputGroup>
      {error && <p className="text-sm text-destructive-ink">{error}</p>}

      {skills.length > 0 && (
        <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
          {groupSkills(skills).map((group) => (
            <div key={group.name} className="grid items-start gap-2 border-t px-3.5 py-3 first:border-t-0 sm:grid-cols-[130px_minmax(0,1fr)]">
              <h3 className="flex items-baseline gap-1.5 pt-1 text-[13px] font-medium">
                {group.name}
                <small className="font-mono text-[11px] text-muted-foreground">{group.skills.length}</small>
              </h3>
              <ul aria-label={`${group.name} skills`} className="flex flex-wrap gap-1.5">
                {group.skills.map((skill) => {
                  const starred = top.includes(skill)
                  return (
                    <li key={skill} className={cn("inline-flex h-7 items-center rounded-sm border pr-0.5 pl-2.5 text-[13px] font-medium", starred ? "border-transparent bg-brand-soft text-brand-ink" : "bg-muted")}>
                      {skill}
                      <button type="button" aria-label={`${starred ? "Unstar" : "Star"} ${skill}`} aria-pressed={starred} className={cn(iconButton, "ml-1 size-[22px]", starred && "text-brand-ink")} onClick={() => star(skill)}>
                        <StarIcon className={cn("size-[13px]", starred && "fill-current")} aria-hidden />
                      </button>
                      <button type="button" aria-label={`Remove ${skill}`} className={cn(iconButton, "size-[22px]", starred && "text-brand-ink")} onClick={() => remove(skill)}>
                        <XIcon className="size-[13px]" aria-hidden />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
      <SkillHints skills={skills} onAdd={add} />
    </Section>
  )
}
