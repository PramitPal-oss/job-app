import { expect, test, type Page } from "@playwright/test"

import { onboardedState } from "../src/mocks/handlers"

/** Every visible control must show a hand, or "not allowed" / "progress" when it can't be used. */
async function wrongCursors(page: Page, where: string) {
  return page.evaluate((where) => {
    const clickable =
      'button, a[href], summary, select, label[for], input[type="checkbox"], input[type="radio"], [role="button"], [role="tab"], [role="option"], [role="menuitem"], [role="menuitemradio"], [role="checkbox"], [role="radio"]'
    return [...document.querySelectorAll<HTMLElement>(clickable)]
      .filter((el) => {
        const box = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        // Skip hidden elements, screen-reader-only text and the framework's dev tools.
        return box.width > 2 && box.height > 2 && style.visibility !== "hidden" && !el.closest("nextjs-portal, .sr-only")
      })
      .filter((el) => {
        const label = el instanceof HTMLLabelElement ? (el.control as HTMLInputElement | null) : null
        // A label for a text field keeps the pointer; for a disabled control it says so.
        const disabled = el.matches(":disabled, [aria-disabled='true'], [data-disabled]:not([data-disabled='false'])") || Boolean(label?.disabled)
        const cursor = getComputedStyle(el).cursor
        return disabled ? cursor !== "not-allowed" : !["pointer", "progress"].includes(cursor)
      })
      .map((el) => `${where}: ${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}" has ${getComputedStyle(el).cursor}`)
  }, where)
}

test("every clickable thing shows a hand cursor, across the app", async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1280, height: 860 })
  const state = onboardedState()
  state.status = { [state.jobs[3]!.id]: { status: "applied", markedAt: new Date().toISOString() } }
  await page.addInitScript((saved) => {
    if (!sessionStorage.getItem("jt-mock-state")) sessionStorage.setItem("jt-mock-state", saved)
  }, JSON.stringify(state))

  const found: string[] = []
  const check = async (where: string) => {
    await page.waitForTimeout(400)
    found.push(...(await wrongCursors(page, where)))
  }

  await page.goto("/jobs")
  await expect(page.getByRole("article").first()).toBeVisible()
  await check("jobs")
  await page.getByRole("button", { name: "Location" }).click()
  await check("jobs filter menu")
  await page.keyboard.press("Escape")
  await page.getByRole("combobox", { name: "Sort" }).click()
  await check("jobs sort menu")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: /choose from/ }).first().click()
  await check("jobs link menu")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: /Your account/ }).click()
  await check("account menu")
  await page.keyboard.press("Escape")
  await page.getByRole("article").first().getByRole("button").first().click({ position: { x: 5, y: 5 } })
  await check("job details")
  expect(await page.getByRole("article").first().evaluate((el) => getComputedStyle(el).cursor)).toBe("pointer")

  await page.goto("/applied")
  await expect(page.getByText("Marked applied")).toBeVisible()
  await check("applied")
  await page.goto("/dismissed")
  await check("dismissed")

  await page.goto("/settings")
  await expect(page.getByRole("progressbar", { name: "Profile strength" })).toBeVisible()
  await check("profile")
  await page.getByRole("group", { name: "Role 1" }).getByRole("button", { name: /^Edit/ }).click()
  await check("profile role editor")
  await page.getByRole("tab", { name: "Job preferences" }).click()
  await check("preferences")
  await page.getByRole("combobox", { name: "City" }).click()
  await check("city menu")
  await page.keyboard.press("Escape")
  await page.getByRole("tab", { name: "CV & data" }).click()
  await check("cv and data")
  await page.getByRole("button", { name: "Delete extracted details" }).click()
  await check("confirm dialog")
  await page.keyboard.press("Escape")

  await page.goto("/onboarding/cv")
  await check("upload, boxes unticked")
  await page.goto("/onboarding/preferences")
  await expect(page.getByRole("button", { name: "Save and find jobs" })).toBeVisible()
  await check("onboarding preferences")
  await page.goto("/login")
  await check("login")

  expect([...new Set(found)]).toEqual([])
})
