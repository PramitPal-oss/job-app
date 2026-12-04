# Navigation

The app's main navigation: a left sidebar on desktop (768px and wider) and a bottom tab bar on mobile.

- Items: Jobs, Applied, Dismissed, Profile & Preferences, and Log out at the bottom of the sidebar. Counts show how many jobs each list holds.
- Mobile tab bar has four tabs (Jobs, Applied, Dismissed, Profile); **Log out** lives at the bottom of the Profile screen.
- **shadcn/ui:** `Sidebar` (`variant="inset"` off; plain `sidebar` collapsible="offcanvas" below md), `SidebarHeader` with the brand, `SidebarGroupLabel` "Your search", `SidebarMenu` / `SidebarMenuItem` / `SidebarMenuButton isActive` / `SidebarMenuBadge` for counts, and the account DropdownMenu in `SidebarFooter`. The mobile tab bar is custom (shadcn has none): a fixed `nav` of four links.
- Current item: `aria-current="page"`, raised onto `surface` with a hairline border and `shadow-xs`, bold label and an emerald icon, so it is not colour-only.
- Sidebar width is `--sidebar-width` (240px), on `bg`, with an uppercase overline above the items and the account (initial + email) at the bottom. The tab bar is 64px tall plus the safe-area inset.
