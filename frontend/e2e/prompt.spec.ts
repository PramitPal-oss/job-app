import { expect, test } from "@playwright/test"

import { onboardedState } from "../src/mocks/handlers"

const LONG = "Software Development Engineer II Full Stack Platform and Payments Infrastructure (SDE2) - Contract, Immediate Joiners"

for (const [name, width] of [["desktop", 1280], ["phone", 360]] as const) {
  test(`"Did you apply?" stays inside its box with a long title (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const state = onboardedState()
    await page.addInitScript(
      ([saved, title]) => {
        if (sessionStorage.getItem("jt-mock-state")) return
        sessionStorage.setItem("jt-mock-state", saved!)
        localStorage.setItem("jt-opened-job", JSON.stringify({ id: "x", title, company: "A Very Long Company Name Technologies Private Limited", location: "Bengaluru, Karnataka", source: "Shine" }))
      },
      [JSON.stringify(state), LONG]
    )
    await page.goto("/jobs")
    await expect(page.getByRole("article").first()).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event("focus")))

    const dialog = page.getByRole(name === "phone" ? "dialog" : "alertdialog", { name: "Did you apply?" })
    await expect(dialog).toBeVisible()
    await page.waitForTimeout(600)
    const box = (await dialog.boundingBox())!
    for (const part of [dialog.getByText(LONG), dialog.getByRole("button", { name: "Not interested" }), dialog.getByRole("button", { name: /Yes, I applied/ })]) {
      const inner = (await part.boundingBox())!
      expect(inner.x).toBeGreaterThanOrEqual(box.x - 0.5)
      expect(inner.x + inner.width).toBeLessThanOrEqual(box.x + box.width + 0.5)
    }
    if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/prompt-${name}.png` })
  })
}
