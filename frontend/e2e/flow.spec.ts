import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

const shots = process.env.SHOTS_DIR
const shot = async (page: Page, name: string) => {
  if (shots) await page.waitForTimeout(500).then(() => page.screenshot({ path: `${shots}/${name}.png`, animations: "disabled" }))
}

async function accessible(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
  const found = violations.map((v) => `${name}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target} ${v.nodes[0]?.failureSummary?.split("\n")[1] ?? ""}`)
  expect.soft(found).toEqual([])
}

async function signIn(page: Page) {
  await page.goto("/jobs")
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByText("Your session ended")).toHaveCount(0)
  await page.getByRole("button", { name: "Send code" }).click()
  await expect(page.getByText("Enter a full email address")).toBeVisible()
  await page.getByLabel("Email").fill("you@example.com")
  await accessible(page, "login")
  await shot(page, "login")
  await page.getByRole("button", { name: "Send code" }).click()
  await expect(page).toHaveURL(/\/verify/)
}

async function onboard(page: Page) {
  await expect(page).toHaveURL(/\/onboarding\/cv/)
  const choose = page.getByRole("button", { name: "Choose a file" })
  await expect(choose).toBeDisabled()
  // Later steps stay locked until there is something to show.
  await expect(page.getByRole("link", { name: /Job preferences/ })).toHaveCount(0)
  for (const box of await page.getByRole("checkbox").all()) await box.check()
  await accessible(page, "cv")
  await shot(page, "cv")
  await page.getByLabel("CV file").setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") })
  await expect(page).toHaveURL(/\/onboarding\/profile/)
  await expect(page.getByText("AI can make mistakes")).toBeVisible()
  // The profile's titles have suggestions too.
  const own = page.getByRole("combobox", { name: "Job titles" })
  await own.fill("back")
  await expect(page.getByRole("option", { name: /Backend Developer/ })).toBeVisible()
  await own.fill("")
  await accessible(page, "review")
  await shot(page, "review")
  await page.getByRole("button", { name: "Confirm" }).click()
  await expect(page).toHaveURL(/\/onboarding\/preferences/)
  // The steps navigate both ways.
  const steps = page.getByRole("navigation", { name: "Setup steps" })
  await steps.getByRole("link", { name: /Upload CV/ }).click()
  await expect(page).toHaveURL(/\/onboarding\/cv/)
  await page.getByRole("link", { name: "Review current profile" }).or(page.getByRole("button", { name: "Review current profile" })).first().click()
  await expect(page).toHaveURL(/\/onboarding\/profile/)
  await steps.getByRole("link", { name: /Job preferences/ }).click()
  await expect(page).toHaveURL(/\/onboarding\/preferences/)
  await expect(page.getByRole("button", { name: "Remove Full Stack Developer" })).toBeVisible()
  // Titles are suggested, can be picked by keyboard, and stop at three.
  const titles = page.getByRole("combobox", { name: "Job titles to search for" })
  await titles.fill("front")
  await expect(page.getByRole("option", { name: /Frontend Developer.*in 5 of your jobs/ })).toBeVisible()
  await titles.press("ArrowDown")
  await titles.press("Enter")
  await expect(page.getByRole("button", { name: "Remove Frontend Developer" })).toBeVisible()
  await titles.fill("react")
  await page.getByRole("option", { name: /React Developer/ }).click()
  await expect(titles).toHaveCount(0)
  await expect(page.getByText("3 of 3 titles. Remove one to add another.")).toBeVisible()
  await page.getByRole("button", { name: "Remove React Developer" }).click()
  // Removing a title must not leave the list hanging open.
  await expect(page.getByRole("listbox", { name: "Suggested job titles" })).toBeHidden()
  await page.getByRole("button", { name: "Remove Frontend Developer" }).click()

  // AI title ideas on request, and skills that jobs ask for.
  await page.getByRole("button", { name: "Suggest titles from my CV" }).click()
  await page.getByRole("button", { name: "Add title AI Engineer" }).click()
  await expect(page.getByRole("button", { name: "Remove AI Engineer" })).toBeVisible()
  await expect(page.getByText(/in your 12 AI-scored jobs/)).toBeVisible()
  await page.getByRole("button", { name: "Add skill AWS, asked in 5 jobs" }).click()
  await expect(page.getByRole("button", { name: "Remove AWS" })).toBeVisible()
  await expect(page.getByRole("button", { name: /Add skill AWS/ })).toHaveCount(0)
  await page.getByRole("button", { name: "Remove AI Engineer" }).click()

  // A city is required, picked from the list; the country is fixed.
  await expect(page.getByRole("combobox", { name: "Country" })).toBeDisabled()
  await page.getByRole("button", { name: "Save and find jobs" }).click()
  await expect(page.getByText("Choose at least one city.")).toBeVisible()
  await page.getByRole("combobox", { name: "City" }).click()
  await page.getByPlaceholder("Type a city name").fill("Kolk")
  await page.getByRole("option", { name: /Kolkata/ }).click()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Remove Kolkata" })).toBeVisible()
  await expect(page.getByRole("dialog")).toHaveCount(0) // the city menu has finished closing
  await expect(page.getByText("1 search per refresh")).toBeVisible()
  await accessible(page, "preferences")
  await shot(page, "preferences")
  await page.getByRole("button", { name: "Save and find jobs" }).click()
  await expect(page).toHaveURL(/\/jobs/)
}

test("main flow: sign in, onboard, filter, apply, undo, log out", async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 860 })
  // Never leave the test for the made-up job sites.
  await context.route(/example\.invalid/, (route) => route.fulfill({ body: "job page" }))
  await signIn(page)

  const code = page.getByRole("textbox", { name: "6-digit code" })
  await code.fill("111111")
  await expect(page.getByText("4 attempts left")).toBeVisible()
  await shot(page, "verify")
  await code.fill("123456")
  await onboard(page)

  const cards = page.getByRole("article")
  await expect(cards).toHaveCount(4)
  await expect(page.getByText("Found 3 days ago")).toBeVisible()
  await shot(page, "jobs")
  await accessible(page, "jobs")

  await page.getByRole("searchbox", { name: "Search jobs" }).fill("kestrel")
  await expect(page).toHaveURL(/search=kestrel/)
  await expect(cards).toHaveCount(1)
  await page.reload()
  await expect(cards).toHaveCount(1)
  await page.getByRole("searchbox", { name: "Search jobs" }).fill("zzzz")
  await page.getByRole("button", { name: "Clear filters" }).click()
  await expect(cards).toHaveCount(4)

  await page.getByRole("button", { name: "Software Engineer II" }).click()
  const details = page.getByRole("complementary", { name: "Job details" })
  await expect(details.getByText("Location is outside your preferences")).toBeVisible()
  await shot(page, "jobs-details")
  await accessible(page, "details")
  await details.getByRole("button", { name: "Close job details" }).click()

  // Open a job link, then come back to the tab.
  const popup = context.waitForEvent("page")
  await cards.filter({ hasText: "Kestrel" }).getByRole("link", { name: /Open job/ }).click()
  await (await popup).close()
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  const prompt = page.getByRole("alertdialog", { name: "Did you apply?" })
  await expect(prompt).toBeVisible()
  await shot(page, "prompt")
  await prompt.getByRole("button", { name: "Yes, I applied" }).click()
  await expect(cards).toHaveCount(3)
  await expect(page.getByText("Moved to Applied")).toBeVisible()

  await cards.filter({ hasText: "Orbitlane" }).getByRole("button", { name: "Dismiss" }).click()
  await expect(cards).toHaveCount(2)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(cards).toHaveCount(3)

  await page.getByRole("link", { name: "Applied", exact: true }).click()
  await expect(page.getByText("Marked applied")).toBeVisible()
  await shot(page, "applied")
  await accessible(page, "applied")
  await page.getByRole("button", { name: "Undo Senior Frontend Engineer" }).click()
  await expect(page.getByText("Nothing here yet")).toBeVisible()

  await page.getByRole("link", { name: "Profile & Preferences" }).first().click()
  await expect(page.getByRole("heading", { name: "Your CV" })).toBeVisible()
  await shot(page, "settings")
  await accessible(page, "settings")
  await page.getByRole("button", { name: /Your account/ }).click()
  await page.getByRole("menuitem", { name: "Log out" }).click()
  await expect(page).toHaveURL(/\/login/)
})

test("phone, dark: tab bar, filter sheet, full-screen details, delete data", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: "dark" })
  await signIn(page)
  await page.getByRole("textbox", { name: "6-digit code" }).fill("123456")
  await onboard(page)

  const cards = page.getByRole("article")
  await expect(cards).toHaveCount(4)
  await shot(page, "phone-jobs")
  await accessible(page, "phone-jobs-dark")
  await page.getByRole("button", { name: /Filters/ }).click()
  const sheet = page.getByRole("dialog", { name: "Filters" })
  await sheet.getByRole("checkbox", { name: "Remote", exact: true }).check()
  await expect(sheet.getByRole("button", { name: "Show 1 job" })).toBeVisible()
  await shot(page, "phone-filters")
  await sheet.getByRole("button", { name: "Show 1 job" }).click()
  await expect(cards).toHaveCount(1)

  await page.getByRole("button", { name: "Senior Frontend Engineer" }).click()
  await expect(page.getByRole("button", { name: "Back to jobs" })).toBeVisible()
  await shot(page, "phone-details")
  await page.goBack()
  await expect(page.getByRole("button", { name: "Back to jobs" })).toBeHidden()

  await page.getByRole("link", { name: "Profile", exact: true }).click()
  await page.getByRole("button", { name: "Delete extracted details" }).click()
  await shot(page, "phone-confirm")
  const destroy = page.getByRole("button", { name: "Delete details" })
  await expect(destroy).toHaveAttribute("data-variant", "destructive")
  await destroy.click()
  await expect(page).toHaveURL(/\/onboarding\/cv/)
})

test("limit and failure states keep saved jobs", async ({ page }) => {
  await signIn(page)
  await page.getByRole("textbox", { name: "6-digit code" }).fill("123456")
  await onboard(page)
  for (const [scenario, text] of [
    ["ai-limit", "AI scoring limit reached for today"],
    ["search-limit", "Job search limit reached for this month"],
    ["fetch-failed", "Couldn't fetch new jobs"],
  ] as const) {
    await page.evaluate((s) => localStorage.setItem("jt-mock-scenario", s), scenario)
    await page.reload()
    await expect(page.getByText(text)).toBeVisible()
    await expect(page.getByRole("article")).toHaveCount(4)
  }
  await page.evaluate(() => localStorage.setItem("jt-mock-scenario", "jobs-error"))
  await page.reload()
  await expect(page.getByText("Couldn't load your jobs")).toBeVisible({ timeout: 15_000 })
})
