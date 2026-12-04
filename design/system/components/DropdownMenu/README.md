# DropdownMenu

A menu of actions or settings opened from a button: the account menu at the foot of the sidebar, and overflow actions on a job.

- **shadcn/ui:** `DropdownMenu`, `DropdownMenuTrigger asChild`, `DropdownMenuContent` (`side="top"` for the account menu), `DropdownMenuLabel`, `DropdownMenuItem`, `DropdownMenuShortcut`, `DropdownMenuSeparator`, `DropdownMenuRadioGroup` + `DropdownMenuRadioItem` for the theme. Icons are lucide at 16px in `--muted-foreground`.
- The account trigger (`jt-userbtn`) shows avatar, name and email with an up/down chevron; it sits at the bottom of the sidebar (shadcn `SidebarFooter` + `SidebarMenuButton size="lg"`).
- Group items with separators: navigation, data actions, theme, then Log out last.
- Destructive items use `--destructive-ink` text and a `--destructive-soft` hover (shadcn `variant="destructive"`).
- Shortcuts are hints only; register them only if the app really supports them.
