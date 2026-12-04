"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { usePreferences, useProfile } from "@/lib/api/queries"
import { ProfilePage } from "./profile-page"

export function SettingsView() {
  const profile = useProfile()
  const preferences = usePreferences()

  if (!profile.data || !preferences.data) {
    return (
      <div className="mx-auto grid w-full max-w-[1120px] gap-6 px-4 py-8 md:px-10" aria-busy="true" aria-label="Loading your profile">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }
  return <ProfilePage profile={profile.data} preferences={preferences.data} />
}
