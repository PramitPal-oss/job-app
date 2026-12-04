"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { LinkSpinner } from "@/components/shared/link-spinner"
import { cn } from "@/lib/utils"
import { isActive, navItems } from "./nav-items"

export function MobileTabBar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {navItems.filter((item) => !("phone" in item)).map(({ href, shortLabel, icon: Icon }) => {
        const active = isActive(pathname, href) || (href === "/settings" && isActive(pathname, "/cv-review"))
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "grid content-center justify-items-center gap-[3px] text-[11px] leading-[14px] font-medium text-muted-foreground",
              active && "font-semibold text-foreground"
            )}
          >
            <span
              className={cn(
                "grid h-7 w-[52px] place-items-center rounded-full transition-colors",
                active && "bg-brand-soft text-brand-ink"
              )}
            >
              <LinkSpinner>
                <Icon className="size-[18px]" aria-hidden />
              </LinkSpinner>
            </span>
            {shortLabel}
          </Link>
        )
      })}
    </nav>
  )
}
