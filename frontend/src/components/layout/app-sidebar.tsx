"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { AccountMenu } from "./account-menu"
import { Brand } from "./brand"
import { isActive, navItems } from "./nav-items"

/** Desktop only (>= 768px). Phones use MobileTabBar. */
export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="none" className="sticky top-0 hidden h-svh border-r border-sidebar-border md:flex">
      <SidebarHeader className="px-5 pt-5 pb-2">
        <Brand />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          <SidebarGroup className="px-3">
            <SidebarGroupLabel className="text-[11px] font-semibold tracking-[0.08em] uppercase">
              Your search
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {navItems.map(({ href, label, icon: Icon }) => {
                  const active = isActive(pathname, href)
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        className="h-[34px] gap-2.5 border border-transparent px-2.5 font-medium data-active:border-border data-active:font-semibold data-active:shadow-xs data-active:[&_svg]:text-brand"
                      >
                        <Link href={href} aria-current={active ? "page" : undefined}>
                          <Icon aria-hidden />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <AccountMenu />
      </SidebarFooter>
    </Sidebar>
  )
}
