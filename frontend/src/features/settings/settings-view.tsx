"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { FileIcon, LogOutIcon, Trash2Icon, UploadIcon } from "lucide-react"
import Link from "next/link"
import * as React from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/layout/page-header"
import { LinkSpinner } from "@/components/shared/link-spinner"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { errorMessage } from "@/features/auth/messages"
import { useLogout } from "@/features/auth/use-logout"
import { PreferencesForm } from "@/features/profile/preferences-form"
import { ProfileForm } from "@/features/profile/profile-form"
import { toPreferencesForm, toPreferencesInput, toProfileForm, toProfileInput, type PreferencesFormValues, type ProfileFormValues } from "@/features/profile/schemas"
import { ThemeToggle } from "@/features/theme/theme-toggle"
import { deleteCv, deleteProfile, savePreferences, saveProfile } from "@/lib/api/endpoints"
import { keys, usePreferences, useProfile } from "@/lib/api/queries"
import { longDate } from "@/lib/format"

function Confirm({ trigger, title, children, action, onConfirm }: { trigger: React.ReactNode; title: string; children: React.ReactNode; action: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            <Trash2Icon aria-hidden /> {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function SettingsView() {
  const client = useQueryClient()
  const profile = useProfile()
  const preferences = usePreferences()
  const logout = useLogout()
  const onError = (error: unknown) => toast.error(errorMessage(error))
  const refreshData = () => client.invalidateQueries({ queryKey: keys.jobs })

  const updateProfile = useMutation({
    mutationFn: (values: ProfileFormValues) => saveProfile(toProfileInput(values)),
    onSuccess: ({ profile }) => {
      client.setQueryData(keys.profile, profile)
      toast.success("Profile saved")
      void refreshData()
    },
    onError,
  })
  const updatePreferences = useMutation({
    mutationFn: (values: PreferencesFormValues) => savePreferences(toPreferencesInput(values)),
    onSuccess: ({ preferences }) => {
      client.setQueryData(keys.preferences, preferences)
      toast.success("Saved jobs update now. Refresh to search again.")
      void refreshData()
    },
    onError,
  })
  const removeCv = useMutation({
    mutationFn: deleteCv,
    onSuccess: ({ profile }) => {
      client.setQueryData(keys.profile, profile)
      toast.success("CV deleted")
    },
    onError,
  })
  const removeDetails = useMutation({
    mutationFn: deleteProfile,
    onSuccess: async () => {
      toast.success("Extracted details deleted")
      client.removeQueries({ queryKey: keys.profile })
      client.removeQueries({ queryKey: keys.jobs })
      // The app guard now sends the person back to onboarding.
      await client.invalidateQueries({ queryKey: keys.me })
    },
    onError,
  })

  const uploaded = profile.data?.cvUploadedAt

  return (
    <>
      <PageHeader title="Profile & Preferences" />
      <div className="grid max-w-[880px] gap-6 px-4 pb-6 md:px-8">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Your CV</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {uploaded ? (
              <p className="flex items-center gap-3 rounded-lg border p-3">
                <FileIcon className="size-4 text-muted-foreground" aria-hidden />
                CV uploaded {longDate(uploaded)}
              </p>
            ) : (
              <p className="text-muted-foreground">No CV on file. Your profile details below are still used for matching.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link href="/onboarding/cv?replace=1">
                  <LinkSpinner>
                    <UploadIcon aria-hidden />
                  </LinkSpinner>
                  {uploaded ? "Replace CV" : "Upload a CV"}
                </Link>
              </Button>
              {uploaded && (
                <Confirm title="Delete your CV?" action="Delete CV" onConfirm={() => removeCv.mutate()} trigger={<Button variant="ghost" disabled={removeCv.isPending}>{removeCv.isPending ? <Spinner /> : <Trash2Icon aria-hidden />} Delete CV</Button>}>
                  We&apos;ll remove the record of your CV upload. Your profile details stay.
                </Confirm>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Replacing your CV reads it again and asks you to review the new details. Your preferences stay.</p>
          </CardContent>
        </Card>

        <section aria-labelledby="profile-heading" className="grid gap-3">
          <h2 id="profile-heading" className="font-semibold">Profile</h2>
          {profile.data ? (
            <ProfileForm
              key={profile.data.profileVersion}
              defaultValues={toProfileForm(profile.data)}
              onSubmit={(v) => updateProfile.mutate(v)}
              footer={<Button type="submit" disabled={updateProfile.isPending}>{updateProfile.isPending && <Spinner />}Save profile</Button>}
            />
          ) : (
            <Skeleton className="h-72 rounded-xl" />
          )}
        </section>

        <section aria-labelledby="preferences-heading" className="grid gap-3">
          <h2 id="preferences-heading" className="font-semibold">Job preferences</h2>
          {preferences.data ? (
            <PreferencesForm
              defaultValues={toPreferencesForm(preferences.data)}
              onSubmit={(v) => updatePreferences.mutate(v)}
              footer={
                <>
                  <span className="mr-auto text-xs text-muted-foreground">Saved jobs update now. Refresh to search again.</span>
                  <Button type="submit" disabled={updatePreferences.isPending}>{updatePreferences.isPending && <Spinner />}Save preferences</Button>
                </>
              }
            />
          ) : (
            <Skeleton className="h-72 rounded-xl" />
          )}
        </section>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Delete your data</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid justify-items-start gap-3">
            <p className="text-muted-foreground">Delete the summary, skills, titles, work history, education and projects in your profile. Your applied and dismissed lists stay.</p>
            <Confirm title="Delete extracted details?" action="Delete details" onConfirm={() => removeDetails.mutate()} trigger={<Button variant="outline" disabled={removeDetails.isPending}>{removeDetails.isPending ? <Spinner /> : <Trash2Icon aria-hidden />} Delete extracted details</Button>}>
              We&apos;ll delete your summary, skills, years of experience, job titles, work history, education and projects. Job matching stops until you upload a CV or fill them in again. This can&apos;t be undone.
            </Confirm>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          <ThemeToggle />
          <Button variant="outline" className="md:hidden" disabled={logout.isPending} onClick={() => logout.mutate()}>
            {logout.isPending ? <Spinner /> : <LogOutIcon aria-hidden />} Log out
          </Button>
        </div>
      </div>
    </>
  )
}
