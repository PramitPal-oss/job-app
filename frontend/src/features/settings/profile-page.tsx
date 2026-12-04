"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { errorMessage } from "@/features/auth/messages"
import { useLogout } from "@/features/auth/use-logout"
import { preferencesFormSchema, profileFormSchema, toPreferencesForm, toPreferencesInput, toProfileForm, toProfileInput, type PreferencesFormValues, type ProfileFormValues } from "@/features/profile/schemas"
import { TitleField } from "@/features/profile/title-field"
import { deleteCv, deleteProfile, savePreferences, saveProfile } from "@/lib/api/endpoints"
import { keys, useMe } from "@/lib/api/queries"
import type { Preferences, Profile } from "@/lib/api/types"
import { DataTab } from "./data-tab"
import { EntryList } from "./entry-list"
import { ProfileHeader } from "./profile-header"
import { duration, monthsBetween, profileStrength } from "./profile-insights"
import { SearchTab } from "./search-tab"
import { Section } from "./section"
import { SkillsSection } from "./skills-section"
import { SummaryCard } from "./summary-card"

const trigger =
  "h-11 flex-none rounded-none border-0 px-3 text-sm font-medium after:bottom-0! data-active:bg-transparent data-active:shadow-none dark:data-active:bg-transparent"

export function ProfilePage({ profile, preferences }: { profile: Profile; preferences: Preferences }) {
  const client = useQueryClient()
  const email = useMe().data?.email ?? ""
  const logout = useLogout()
  const [tab, setTab] = React.useState("profile")
  const [openId, setOpenId] = React.useState<string | null>(null)

  // `values` keeps the forms in step with the server after a save.
  const form = useForm<ProfileFormValues>({ resolver: zodResolver(profileFormSchema), values: React.useMemo(() => toProfileForm(profile), [profile]) })
  const search = useForm<PreferencesFormValues>({ resolver: zodResolver(preferencesFormSchema), values: React.useMemo(() => toPreferencesForm(preferences), [preferences]) })
  const values = useWatch({ control: form.control }) as ProfileFormValues
  const dirtyProfile = form.formState.isDirty
  const dirtySearch = search.formState.isDirty
  const dirty = dirtyProfile || dirtySearch

  const onError = (error: unknown) => toast.error(errorMessage(error))
  const save = useMutation({
    mutationFn: async (input: { profile?: ProfileFormValues; search?: PreferencesFormValues }) => {
      if (input.profile) client.setQueryData(keys.profile, (await saveProfile(toProfileInput(input.profile))).profile)
      if (input.search) client.setQueryData(keys.preferences, (await savePreferences(toPreferencesInput(input.search))).preferences)
    },
    onSuccess: () => {
      setOpenId(null)
      toast.success("Saved. Saved jobs update now; Refresh to search again.")
      void client.invalidateQueries({ queryKey: keys.jobs })
    },
    onError,
  })
  const removeCv = useMutation({
    mutationFn: deleteCv,
    onSuccess: ({ profile }) => {
      client.setQueryData(keys.profile, profile)
      toast.success("CV deleted. Your profile details stay.")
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

  async function submit() {
    // Check everything changed first, and show the tab with the problem.
    if (dirtyProfile && !(await form.trigger())) return setTab("profile")
    if (dirtySearch && !(await search.trigger())) return setTab("search")
    save.mutate({ profile: dirtyProfile ? form.getValues() : undefined, search: dirtySearch ? search.getValues() : undefined })
  }

  // Leaving the site with unsaved changes asks first.
  React.useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const strength = profileStrength(values)
  const totalMonths = values.workHistory.reduce((sum, r) => sum + monthsBetween(r.start, r.end), 0)
  const goTo = (id: string) => {
    setTab("profile")
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60)
  }
  const missingStars = 5 - Math.min(5, values.topSkills.length)
  const suggestions = [
    ...(missingStars ? [{ label: `Star ${missingStars} more top skill${missingStars === 1 ? "" : "s"}`, gain: `+${missingStars * 4}%`, go: () => goTo("skills") }] : []),
    ...(strength.rolesWithout
      ? [{ label: `Add highlights to ${strength.rolesWithout} role${strength.rolesWithout === 1 ? "" : "s"}`, gain: `+${Math.round((10 * strength.rolesWithout) / values.workHistory.length)}%`, go: () => goTo("experience") }]
      : []),
  ]

  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-6 px-4 pt-8 pb-36 md:px-10">
      <h1 className="sr-only">Profile &amp; Preferences</h1>
      <ProfileHeader email={email} profile={profile} headline={values.headline || values.titles[0] || ""} years={values.yearsExperience} skills={values.skills.length} roles={values.workHistory.length} projects={values.projects.length} strength={strength} suggestions={suggestions} />

      {/* Panels stay mounted (forceMount), so switching tabs never throws away edits. */}
      <Tabs value={tab} onValueChange={setTab} className="gap-0">
        <div className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-md">
          <TabsList variant="line" aria-label="Profile sections" className="gap-1 p-0 group-data-horizontal/tabs:h-11">
            <TabsTrigger value="profile" className={trigger}>Profile</TabsTrigger>
            <TabsTrigger value="search" className={trigger}>Job preferences</TabsTrigger>
            <TabsTrigger value="data" className={trigger}>CV &amp; data</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="profile" forceMount className="data-[state=inactive]:hidden">
          <Section id="about" title="About you" help="Your headline and summary tell the matcher what you do. Keep it to two or three sentences.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(form.formState.errors.headline)}>
                <FieldLabel htmlFor="headline">Headline</FieldLabel>
                <Input id="headline" placeholder={values.titles[0] ?? "Software Engineer"} {...form.register("headline")} />
                {form.formState.errors.headline && <FieldError>{form.formState.errors.headline.message}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(form.formState.errors.yearsExperience)}>
                <FieldLabel htmlFor="years">Total experience (years)</FieldLabel>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Input id="years" inputMode="decimal" className="w-24" {...form.register("yearsExperience")} />
                  {totalMonths > 0 && <span className="text-xs text-muted-foreground">{duration(totalMonths)} from your roles</span>}
                </div>
                {form.formState.errors.yearsExperience && <FieldError>{form.formState.errors.yearsExperience.message}</FieldError>}
              </Field>
            </div>
            <SummaryCard value={values.summary} topSkills={values.topSkills} onChange={(v) => form.setValue("summary", v, { shouldDirty: true })} />
            <TitleField control={form.control} name="titles" id="profile-titles" label="Titles that describe you" max={20} help="The titles to search for are in Job preferences." />
          </Section>
          <SkillsSection form={form} />
          <Section id="experience" title="Experience" help="Newest first. Highlights with numbers make your match reasons more specific." stat={[values.yearsExperience || "–", "years"]}>
            <EntryList name="workHistory" form={form} openId={openId} onOpen={setOpenId} />
          </Section>
          <Section id="education" title="Education" help="Degrees and certifications.">
            <EntryList name="education" form={form} openId={openId} onOpen={setOpenId} />
          </Section>
          <Section id="projects" title="Projects" help="Side projects show skills your roles might not.">
            <EntryList name="projects" form={form} openId={openId} onOpen={setOpenId} />
          </Section>
        </TabsContent>

        <TabsContent value="search" forceMount className="data-[state=inactive]:hidden">
          <SearchTab form={search} />
        </TabsContent>

        <TabsContent value="data">
          <DataTab profile={profile} years={values.yearsExperience} busy={{ cv: removeCv.isPending, details: removeDetails.isPending, logout: logout.isPending }} onDeleteCv={() => removeCv.mutate()} onDeleteDetails={() => removeDetails.mutate()} onLogout={() => logout.mutate()} />
        </TabsContent>
      </Tabs>

      {dirty && (
        <div role="region" aria-label="Unsaved changes" data-savebar className="fixed inset-x-4 bottom-20 z-20 flex flex-wrap items-center gap-2.5 rounded-xl border bg-popover py-2 pr-2 pl-4 shadow-lg md:inset-x-auto md:bottom-6 md:left-[calc(50%+120px)] md:-translate-x-1/2 md:flex-nowrap">
          <span className="mr-auto flex items-center gap-2 text-sm font-medium whitespace-nowrap md:mr-2">
            <span aria-hidden className="size-2 rounded-full bg-warning-ink" />
            Unsaved changes
            <small className="text-xs font-normal text-muted-foreground max-sm:hidden">Matching uses the saved version</small>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              form.reset()
              search.reset()
              setOpenId(null)
              toast.success("Changes discarded.")
            }}
          >
            Discard
          </Button>
          <Button size="sm" disabled={save.isPending} onClick={submit}>
            {save.isPending && <Spinner />}
            Save changes
          </Button>
        </div>
      )}
    </div>
  )
}
