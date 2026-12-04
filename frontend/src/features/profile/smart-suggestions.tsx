"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { PlusIcon, SparklesIcon } from "lucide-react"
import { useWatch, type UseFormReturn } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAiAllowance } from "@/features/ai/use-ai-allowance"
import { errorMessage } from "@/features/auth/messages"
import { ApiError } from "@/lib/api/client"
import { getMarketSkills, suggestTitlesWithAi } from "@/lib/api/endpoints"
import { MAX_TITLES, type PreferencesFormValues } from "./schemas"

type Form = UseFormReturn<PreferencesFormValues>

const includes = (list: string[], value: string) => list.some((v) => v.toLowerCase() === value.toLowerCase())

const chip = "inline-flex min-h-8 items-center gap-1.5 rounded-sm border border-dashed border-border-strong px-2 text-[13px] hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"

/** Asks the AI only when the button is pressed. Nothing is added without a click. */
export function AiTitles({ form }: { form: Form }) {
  const titles = useWatch({ control: form.control, name: "titles" })
  const allowance = useAiAllowance("titles")
  const ai = useMutation({ mutationFn: suggestTitlesWithAi, onSettled: allowance.refresh })
  const ideas = ai.data?.titles.filter((t) => !includes(titles, t)) ?? []
  const full = titles.length >= MAX_TITLES

  const failure =
    ai.error instanceof ApiError && ai.error.code === "AI_UNAVAILABLE" ? "AI isn't available right now. Try again later, or type a title." : ai.error && errorMessage(ai.error)

  return (
    <div className="grid justify-items-start gap-2">
      {!ai.data && (
        <Button type="button" variant="outline" size="sm" disabled={ai.isPending || allowance.blocked} aria-busy={ai.isPending} aria-describedby="titles-ai-allowance" onClick={() => ai.mutate()}>
          {ai.isPending ? <Spinner /> : <SparklesIcon aria-hidden />}
          Suggest titles from my CV
        </Button>
      )}
      {!ai.data && allowance.message && (
        <p id="titles-ai-allowance" className="text-xs text-muted-foreground">
          {allowance.message}
        </p>
      )}
      <div aria-live="polite" className="grid gap-2">
        {failure && <p className="text-[13px] text-destructive-ink">{failure}</p>}
        {ai.data && (
          <>
            <p className="text-xs text-muted-foreground">
              {ideas.length ? `AI ideas from your profile. AI can make mistakes.${full ? " Remove a title to add one." : ""}` : "No other ideas from your profile."}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ideas.map((title) => (
                <button key={title} type="button" className={chip} disabled={full} aria-label={`Add title ${title}`} onClick={() => form.setValue("titles", [...titles, title], { shouldDirty: true, shouldValidate: true })}>
                  <PlusIcon className="size-3.5" aria-hidden />
                  {title}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** Counted from jobs the AI already scored; costs nothing. */
export function SkillHints({ skills, onAdd }: { skills: string[]; onAdd: (skill: string) => void }) {
  const market = useQuery({ queryKey: ["jobs", "market-skills"], queryFn: getMarketSkills })
  const missing = market.data?.skills.filter((s) => !includes(skills, s.skill)) ?? []
  if (!missing.length) return null

  return (
    <div className="grid gap-2">
      <p className="text-xs text-muted-foreground">
        Often asked in your {market.data!.basedOn} AI-scored jobs, not in your list. Add only skills you really have.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {missing.map(({ skill, count }) => (
          <button key={skill} type="button" className={chip} aria-label={`Add skill ${skill}, asked in ${count} jobs`} onClick={() => onAdd(skill)}>
            <PlusIcon className="size-3.5" aria-hidden />
            {skill}
            <span className="font-mono text-xs text-muted-foreground">{count}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
