"use client"

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { ThemeProvider } from "next-themes"
import * as React from "react"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ApiError } from "@/lib/api/client"
import { SIGNED_IN_HINT } from "@/lib/api/queries"
import { MockProvider } from "@/mocks/mock-provider"

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [client] = React.useState(() => {
    // A 401 here means the one refresh attempt failed: the session is over.
    const onError = (error: unknown) => {
      if (error instanceof ApiError && error.code === "UNAUTHENTICATED" && !/^\/(login|verify)/.test(location.pathname)) {
        client.clear()
        const had = localStorage.getItem(SIGNED_IN_HINT)
        localStorage.removeItem(SIGNED_IN_HINT)
        router.replace(had ? "/login?expired=1" : "/login")
      }
    }
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          // Client errors won't fix themselves; only retry network and server faults.
          retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        },
      },
    })
    return client
  })

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <MockProvider>
        <QueryClientProvider client={client}>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster
            position="bottom-center"
            duration={8000}
            mobileOffset={{ bottom: 80 }}
            toastOptions={{
              classNames: {
                toast: "!bg-inverse !text-inverse-foreground !border-0 !rounded-lg !shadow-lg",
                actionButton: "!bg-transparent !text-inverse-action !font-semibold !underline",
              },
            }}
          />
        </QueryClientProvider>
      </MockProvider>
    </ThemeProvider>
  )
}
