import { ArchiveXIcon, BriefcaseIcon, CircleCheckIcon, LayoutDashboardIcon, UserIcon } from "lucide-react"

export const navItems = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboardIcon },
  { href: "/jobs", label: "Jobs", shortLabel: "Jobs", icon: BriefcaseIcon },
  { href: "/applied", label: "Applied", shortLabel: "Applied", icon: CircleCheckIcon },
  { href: "/dismissed", label: "Dismissed", shortLabel: "Dismissed", icon: ArchiveXIcon },
  { href: "/settings", label: "Profile & Preferences", shortLabel: "Profile", icon: UserIcon },
] as const

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
