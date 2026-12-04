import { expect, test } from "@playwright/test"

import { onboardedState } from "../src/mocks/handlers"

// Real descriptions run to thousands of words: the panel must scroll, never the page behind it.
const LONG = Array.from({ length: 200 }, (_, i) => `- Responsibility number ${i + 1} of this role.`).join("\n")

for (const path of ["jobs", "applied"] as const) {
  test(`a long description doesn't stretch the ${path} page`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 640 })
    const state = onboardedState()
    state.jobs = [{ ...state.jobs[0]!, description: LONG }]
    if (path === "applied") state.status = { [state.jobs[0]!.id]: { status: "applied", markedAt: new Date().toISOString() } }
    await page.addInitScript((saved) => {
      if (!sessionStorage.getItem("jt-mock-state")) sessionStorage.setItem("jt-mock-state", saved)
    }, JSON.stringify(state))
    await page.goto(`/${path}`)
    await page.getByRole("button", { name: state.jobs[0]!.title, exact: true }).click()
    const panel = page.getByRole("complementary", { name: "Job details" })
    await expect(panel.getByText("Responsibility number 200")).toBeAttached()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1)
    // The last link is reachable by scrolling inside the panel.
    await panel.getByRole("link", { name: /Naukri.*opens in a new tab/ }).scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/panel-${path}.png`, fullPage: true })
  })
}

test("the selected row's highlight follows the list's rounded corners", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.setViewportSize({ width: 1280, height: 400 })
  const state = onboardedState()
  state.jobs = state.jobs.slice(0, 3)
  state.status = Object.fromEntries(state.jobs.map((j, i) => [j.id, { status: "applied" as const, markedAt: new Date(Date.now() - i * 1000).toISOString() }]))
  await page.addInitScript((saved) => {
    if (!sessionStorage.getItem("jt-mock-state")) sessionStorage.setItem("jt-mock-state", saved)
  }, JSON.stringify(state))
  await page.goto("/applied")
  const rows = page.getByRole("listitem").filter({ hasText: "Marked applied" })
  await expect(rows).toHaveCount(3)
  const corners = (i: number) => rows.nth(i).evaluate((el) => [getComputedStyle(el).borderTopLeftRadius, getComputedStyle(el).borderBottomLeftRadius])
  const [top, middle, bottom] = [await corners(0), await corners(1), await corners(2)]
  expect(top[0]).not.toBe("0px")
  expect(top[1]).toBe("0px")
  expect(middle).toEqual(["0px", "0px"])
  expect(bottom[0]).toBe("0px")
  expect(bottom[1]).not.toBe("0px")
  for (const i of [0, 2]) {
    await rows.nth(i).getByRole("button").first().click()
    await page.waitForTimeout(300)
    if (process.env.SHOTS_DIR) await rows.nth(i).screenshot({ path: `${process.env.SHOTS_DIR}/row-${i}.png` })
    await page.getByRole("button", { name: "Close job details" }).click()
  }
})
