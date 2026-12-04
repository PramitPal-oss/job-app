"use client"

import * as React from "react"

import { worker } from "./browser"

/** Renders nothing until the mock service worker is ready. Loaded only in the browser. */
export default function MockGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    void worker.start({ onUnhandledFrame: "bypass", quiet: true }).then(() => setReady(true))
  }, [])

  return ready ? children : null
}
