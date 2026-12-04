import { defineConfig } from "@playwright/test"

// A production build with the mock API, in its own folder so it doesn't disturb `next dev`.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { baseURL: "http://localhost:3100", channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: "next build && next start -p 3100",
    env: { NEXT_PUBLIC_API_MOCKING: "enabled", NEXT_DIST_DIR: ".next-e2e" },
    url: "http://localhost:3100/login",
    timeout: 240_000,
    reuseExistingServer: false,
  },
})
