"use client"

import { ChevronsUpDownIcon, LogOutIcon, UploadIcon, UserIcon } from "lucide-react"
import Link from "next/link"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { useLogout } from "@/features/auth/use-logout"
import { useMe } from "@/lib/api/queries"
import { ThemeMenuItems } from "@/features/theme/theme-menu-items"

export function AccountMenu() {
  const email = useMe().data?.email ?? ""
  const logout = useLogout()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg">
              <Avatar className="size-7">
                <AvatarFallback>{email.charAt(0).toUpperCase() || "?"}</AvatarFallback>
              </Avatar>
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate text-foreground">Your account</span>
                <span className="truncate text-xs text-muted-foreground">{email}</span>
              </span>
              {logout.isPending ? <Spinner /> : <ChevronsUpDownIcon aria-hidden />}
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width)">
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <UserIcon /> Profile &amp; Preferences
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/onboarding/cv?replace=1">
                <UploadIcon /> Replace CV
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <ThemeMenuItems />
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => logout.mutate()}>
              <LogOutIcon /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
