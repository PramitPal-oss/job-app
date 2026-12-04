"use client"

import { Button } from "@/components/ui/button"

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">Your saved data is safe. Try again.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  )
}
