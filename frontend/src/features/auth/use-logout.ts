"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { logout } from "@/lib/api/endpoints"
import { errorMessage } from "./messages"

export function useLogout() {
  const router = useRouter()
  const client = useQueryClient()
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      client.clear()
      // Nothing about this person should stay in the browser.
      for (const key of ["jt-signed-in", "jt-opened-job", "jt-refresh-until", "jt-refreshed-at"]) localStorage.removeItem(key)
      sessionStorage.removeItem("jt-asked-jobs")
      router.replace("/login")
    },
    onError: (error) => toast.error(`Couldn't log out. ${errorMessage(error)}`),
  })
}
