"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { SparklesIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"

import { LinkSpinner } from "@/components/shared/link-spinner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { errorMessage } from "@/features/auth/messages"
import { ProfileForm } from "@/features/profile/profile-form"
import { toProfileForm, toProfileInput, type ProfileFormValues } from "@/features/profile/schemas"
import { confirmProfile, saveProfile } from "@/lib/api/endpoints"
import { keys, useProfile } from "@/lib/api/queries"
import { PageIntro } from "./onboarding-shell"

export function ReviewProfile() {
  const router = useRouter()
  const client = useQueryClient()
  const params = useSearchParams()
  const manual = params.get("manual") === "1"
  const replace = params.get("replace") === "1"
  const profile = useProfile()
  const confirm = useMutation({
    mutationFn: async (values: ProfileFormValues) => {
      await saveProfile(toProfileInput(values))
      return confirmProfile()
    },
    onSuccess: async ({ profile }) => {
      client.setQueryData(keys.profile, profile)
      await client.invalidateQueries({ queryKey: keys.me })
      router.push(replace ? "/settings" : "/onboarding/preferences")
    },
  })

  const fromAi = !manual && profile.data?.source === "ai"

  return (
    <>
      <PageIntro title="Review your profile">
        {fromAi ? "This is what we found in your CV. Fix anything that's wrong; we'll match jobs against it." : "Add your skills, job titles and work history. We'll match jobs against them."}
      </PageIntro>
      {fromAi && (
        <Alert variant="info" role="note">
          <SparklesIcon />
          <AlertTitle>AI can make mistakes</AlertTitle>
          <AlertDescription>Check every field before you confirm, especially dates and years of experience.</AlertDescription>
        </Alert>
      )}
      {confirm.isError && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{errorMessage(confirm.error)}</AlertDescription>
        </Alert>
      )}
      {profile.isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <ProfileForm
          defaultValues={toProfileForm(profile.data ?? null)}
          onSubmit={(values) => confirm.mutate(values)}
          footer={
            <>
              <Button variant="ghost" className="mr-auto" asChild>
                <Link href={replace ? "/onboarding/cv?replace=1" : "/onboarding/cv"}>
                  <LinkSpinner />
                  Back
                </Link>
              </Button>
              <Button type="submit" disabled={confirm.isPending || confirm.isSuccess} aria-busy={confirm.isPending || confirm.isSuccess}>
                {(confirm.isPending || confirm.isSuccess) && <Spinner />}
                Confirm
              </Button>
            </>
          }
        />
      )}
    </>
  )
}
