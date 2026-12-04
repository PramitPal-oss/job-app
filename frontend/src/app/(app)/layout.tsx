import { AppSidebar } from "@/components/layout/app-sidebar"
import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { AuthGate } from "@/features/auth/auth-gate"
import { ApplyPrompt } from "@/features/tracking/apply-prompt"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate requireProfile>
      <SidebarProvider style={{ "--sidebar-width": "240px" } as React.CSSProperties}>
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <AppSidebar />
        <main id="content" className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
          {children}
        </main>
        <MobileTabBar />
        <ApplyPrompt />
      </SidebarProvider>
    </AuthGate>
  )
}
