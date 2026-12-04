"use client"

import dynamic from "next/dynamic"

const enabled = process.env.NEXT_PUBLIC_API_MOCKING === "enabled"
// ssr: false keeps msw/browser out of the server bundle.
const MockGate = enabled ? dynamic(() => import("./mock-gate"), { ssr: false }) : null

export function MockProvider({ children }: { children: React.ReactNode }) {
  return MockGate ? <MockGate>{children}</MockGate> : children
}
