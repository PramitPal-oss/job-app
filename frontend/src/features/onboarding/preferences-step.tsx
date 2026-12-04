"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { LinkSpinner } from "@/components/shared/link-spinner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { errorMessage } from "@/features/auth/messages"
import { startCooldown } from "@/features/jobs/cooldown"
import { PreferencesForm } from "@/features/profile/preferences-form"
import { MAX_TITLES, toPreferencesForm, toPreferencesInput, type PreferencesFormValues } from "@/features/profile/schemas"
import { refreshJobs, savePreferences } from "@/lib/api/endpoints"
import { usePreferences, useProfile } from "@/lib/api/queries"
import { PageIntro } from "./onboarding-shell"

export function PreferencesStep() {
  const router = useRouter()
  const client = useQueryClient()
  const preferences = usePreferences()
  const profile = useProfile()
  const save = useMutation({
    mutationFn: async (values: PreferencesFormValues) => {
      await savePreferences(toPreferencesInput(values))
      // The first search. If it can't start, Jobs explains why.
      await refreshJobs().then(
        (r) => startCooldown(r.retryAfter),
        () => {}
      )
    },
    onSuccess: async () => {
      await client.invalidateQueries()
      router.push("/jobs")
    },
  })

  const saved = preferences.data
  const defaults = saved && {
    ...saved,
    titles: saved.titles.length ? saved.titles : (profile.data?.titles ?? []).slice(0, MAX_TITLES),
    skills: saved.skills.length ? saved.skills : (profile.data?.skills ?? []),
  }

  return (
    <>
      <PageIntro title="What are you looking for?">
        We search with these and use them to score each job. You can change them any time in Profile &amp; Preferences.
      </PageIntro>
      {(save.isError || preferences.isError) && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{errorMessage(save.error ?? preferences.error)}</AlertDescription>
        </Alert>
      )}
      {!defaults || profile.isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <PreferencesForm
          defaultValues={toPreferencesForm(defaults)}
          onSubmit={(values) => save.mutate(values)}
          footer={
            <>
              <Button variant="ghost" className="mr-auto" asChild>
                <Link href="/onboarding/profile">
                  <LinkSpinner />
                  Back
                </Link>
              </Button>
              <Button type="submit" disabled={save.isPending || save.isSuccess} aria-busy={save.isPending || save.isSuccess}>
                {(save.isPending || save.isSuccess) && <Spinner />}
                Save and find jobs
              </Button>
            </>
          }
        />
      )}
    </>
  )
}
