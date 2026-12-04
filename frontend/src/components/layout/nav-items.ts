import { ArchiveXIcon, BriefcaseIcon, CircleCheckIcon, FileCheckIcon, LayoutDashboardIcon, UserIcon } from "lucide-react"

export const navItems = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboardIcon },
  { href: "/jobs", label: "Jobs", shortLabel: "Jobs", icon: BriefcaseIcon },
  { href: "/applied", label: "Applied", shortLabel: "Applied", icon: CircleCheckIcon },
  { href: "/dismissed", label: "Dismissed", shortLabel: "Dismissed", icon: ArchiveXIcon },
  // No room for a sixth tab: on phones it is reached from Home and Profile.
  { href: "/cv-review", label: "CV review", shortLabel: "CV review", icon: FileCheckIcon, phone: false },
  { href: "/settings", label: "Profile & Preferences", shortLabel: "Profile", icon: UserIcon },
] as const

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
