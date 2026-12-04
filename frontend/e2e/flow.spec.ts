import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

const shots = process.env.SHOTS_DIR
const shot = async (page: Page, name: string) => {
  if (shots) await page.waitForTimeout(500).then(() => page.screenshot({ path: `${shots}/${name}.png`, animations: "disabled" }))
}

async function accessible(page: Page, name: string) {
  // Let fades and slides finish: a half-faded toast reads as low contrast.
  await page.waitForFunction(() => document.getAnimations().every((x) => x.playState !== "running" || x.effect?.getTiming().iterations === Infinity))
  await page.waitForTimeout(450)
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
  test.setTimeout(90_000) // a long journey with several accessibility scans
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
  await expect(page.getByText("Refresh uses 3 of your 196 remaining searches")).toBeVisible()
  await expect(page.getByText("Found 3 days ago")).toBeVisible()
  await expect(page.getByRole("heading", { name: /Strong match/ })).toBeVisible()
  await expect(page.getByRole("heading", { name: /Other matches/ })).toBeVisible()
  await expect(page.getByRole("complementary", { name: "Job details" }).getByText("Select a job")).toBeVisible()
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

  await page.getByRole("button", { name: "Software Engineer II", exact: true }).click()
  const details = page.getByRole("complementary", { name: "Job details" })
  await expect(details.getByText("Location is outside your preferences")).toBeVisible()
  await shot(page, "jobs-details")
  await accessible(page, "details")
  // Previous and next walk the list.
  await expect(details.getByText("4 of 4")).toBeVisible()
  await expect(details.getByRole("button", { name: "Next job" })).toBeDisabled()
  await details.getByRole("button", { name: "Previous job" }).click()
  await expect(details.getByText("3 of 4")).toBeVisible()
  await details.getByRole("button", { name: "Close job details" }).click()
  await expect(details.getByText("Select a job")).toBeVisible()

  // Open a job link, then come back to the tab.
  const popup = context.waitForEvent("page")
  await cards.filter({ hasText: "Kestrel" }).getByRole("link", { name: /^Open Senior Frontend Engineer/ }).click()
  await (await popup).close()
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  const prompt = page.getByRole("alertdialog", { name: "Did you apply?" })
  await expect(prompt).toBeVisible()
  await shot(page, "prompt")
  await prompt.getByRole("button", { name: "Yes, I applied" }).click()
  await expect(cards).toHaveCount(3)
  await expect(page.getByText("Moved to Applied")).toBeVisible()

  await cards.filter({ hasText: "Orbitlane" }).getByRole("button", { name: "Dismiss Software Engineer II" }).click()
  await expect(cards).toHaveCount(2)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(cards).toHaveCount(3)

  await page.getByRole("link", { name: "Applied", exact: true }).click()
  await expect(page.getByText("Marked applied")).toBeVisible()
  await shot(page, "applied")
  await accessible(page, "applied")
  // Details open beside the list, with Undo in place of apply and dismiss.
  await page.getByRole("button", { name: "Senior Frontend Engineer", exact: true }).click()
  const applied = page.getByRole("complementary", { name: "Job details" })
  await expect(applied.getByText("About the role")).toBeVisible()
  await expect(applied.getByRole("button", { name: "Undo" })).toBeVisible()
  await expect(applied.getByRole("button", { name: "Mark as applied" })).toHaveCount(0)
  await shot(page, "applied-details")
  await accessible(page, "applied-details")
  await expect(applied.getByText("1 of 1")).toBeVisible()
  await applied.getByRole("button", { name: "Close job details" }).click()
  await expect(applied.getByText("Select a job")).toBeVisible()
  await page.getByRole("button", { name: "Undo Senior Frontend Engineer" }).click()
  await expect(page.getByText("Nothing here yet")).toBeVisible()

  // Dashboard: tiles, charts with a table view, and acting on a top match.
  await page.getByRole("link", { name: "Dashboard", exact: true }).click()
  const matches = page.getByRole("region", { name: "Top matches to act on" })
  await expect(matches.getByRole("listitem")).toHaveCount(2)
  await expect(page.getByRole("progressbar", { name: "Searches used this month" })).toHaveAttribute("aria-valuenow", "4")
  const applications = page.getByRole("region", { name: "Applications per week" })
  await page.getByRole("button", { name: "Last 4 weeks" }).click()
  await applications.getByRole("button", { name: "Table" }).click()
  await expect(applications.getByRole("row")).toHaveCount(5)
  await applications.getByRole("button", { name: "Chart" }).click()
  await shot(page, "dashboard")
  await accessible(page, "dashboard")
  await matches.getByRole("button", { name: /^Mark .* as applied$/ }).first().click()
  await expect(matches.getByRole("listitem")).toHaveCount(1)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(matches.getByRole("listitem")).toHaveCount(2)

  // Dismissed has the same layout.
  await page.getByRole("link", { name: "Jobs", exact: true }).click()
  await page.getByRole("button", { name: "Dismiss Software Engineer II" }).click()
  await page.getByRole("link", { name: "Dismissed", exact: true }).click()
  await expect(page.getByRole("article")).toHaveCount(1)
  await expect(page.getByRole("article").getByText(/^Dismissed \d/)).toBeVisible()
  await page.getByRole("button", { name: "Software Engineer II", exact: true }).click()
  const dismissed = page.getByRole("complementary", { name: "Job details" })
  await expect(dismissed.getByRole("button", { name: "Undo" })).toBeVisible()
  await shot(page, "dismissed-details")
  await accessible(page, "dismissed")
  await dismissed.getByRole("button", { name: "Undo" }).click()
  await expect(page.getByText("Nothing dismissed")).toBeVisible()

  await page.getByRole("link", { name: "Profile & Preferences" }).first().click()
  await expect(page.getByRole("progressbar", { name: "Profile strength" })).toBeVisible()
  await shot(page, "settings")
  await accessible(page, "settings")
  // Nothing to save until something changes.
  const bar = page.getByRole("region", { name: "Unsaved changes" })
  await expect(bar).toHaveCount(0)

  // Star a skill, add a market skill; edits survive switching tabs and can be discarded.
  await page.getByRole("button", { name: "Star React", exact: true }).click()
  await expect(page.getByRole("list", { name: "Top skills", exact: true }).getByText("React", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Add skill AWS, asked in 5 jobs" }).click()
  await expect(page.getByRole("list", { name: "DevOps & tools skills" }).getByText("AWS")).toBeVisible()
  await expect(bar).toBeVisible()
  await page.getByRole("tab", { name: "Job preferences" }).click()
  await page.getByRole("radio", { name: "60 days" }).click()
  await shot(page, "settings-preferences")
  await accessible(page, "settings-preferences")
  await page.getByRole("tab", { name: "Profile" }).click()
  await expect(page.getByRole("button", { name: "Unstar React" }).first()).toBeVisible()
  // A toast must not cover the save bar.
  await expect
    .poll(async () => {
      const toast = await page.locator("[data-sonner-toast]").first().boundingBox()
      const box = await bar.boundingBox()
      return !toast || !box || toast.y + toast.height <= box.y
    })
    .toBe(true)
  await bar.getByRole("button", { name: "Discard" }).click()
  await expect(page.getByRole("button", { name: "Star React", exact: true })).toBeVisible()
  await expect(bar).toHaveCount(0)

  // AI offers versions; picking one only fills the field.
  await page.getByRole("button", { name: "Write with AI" }).click()
  await expect(page.getByRole("list", { name: "AI summary options" }).getByRole("listitem")).toHaveCount(2)
  await shot(page, "summary-ai")
  await accessible(page, "summary-ai")
  await page.getByRole("button", { name: "Use option 1" }).click()
  await expect(page.getByText("who cut load time by 40%")).toBeVisible()
  await expect(bar).toBeVisible()
  await bar.getByRole("button", { name: "Discard" }).click()

  // Edit a role and the summary, then save once.
  const role = page.getByRole("group", { name: "Role 1" })
  await expect(role.getByLabel("Company")).toBeHidden()
  // The CV's points are readable without opening the editor.
  await expect(role.getByRole("listitem")).toHaveCount(3)
  await role.getByRole("button", { name: "Show all 4 points" }).click()
  await expect(role.getByText("Mentored two developers.")).toBeVisible()
  await shot(page, "experience")
  await role.getByRole("button", { name: "Edit Software Engineer" }).click()
  await role.getByLabel("Company").fill("New Company")
  await page.getByRole("button", { name: "Edit summary" }).click()
  await page.getByRole("textbox", { name: "Summary" }).fill("I build React apps.")
  await page.getByRole("button", { name: "Done" }).last().click()
  await shot(page, "settings-editing")
  await accessible(page, "settings-editing")
  await bar.getByRole("button", { name: "Save changes" }).click()
  await expect(bar).toHaveCount(0)
  await page.reload()
  await expect(page.getByText("New Company")).toBeVisible()
  await page.getByRole("tab", { name: "CV & data" }).click()
  await shot(page, "settings-data")
  await accessible(page, "settings-data")
  await page.getByRole("tab", { name: "Profile" }).click()
  // The tab bar must not scroll, even on a narrow phone.
  const fits = () => page.getByRole("tablist").evaluate((el) => !/auto|scroll/.test(getComputedStyle(el).overflowX + getComputedStyle(el).overflowY) && el.getBoundingClientRect().right <= window.innerWidth)
  await page.setViewportSize({ width: 360, height: 800 })
  await expect.poll(fits).toBe(true)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await shot(page, "settings-phone")
  await page.setViewportSize({ width: 1280, height: 860 })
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

  await page.getByRole("button", { name: "Senior Frontend Engineer", exact: true }).click()
  await expect(page.getByRole("button", { name: "Back to jobs" })).toBeVisible()
  await shot(page, "phone-details")
  await page.goBack()
  await expect(page.getByRole("button", { name: "Back to jobs" })).toBeHidden()

  await page.getByRole("link", { name: "Home", exact: true }).click()
  await expect(page.getByRole("region", { name: "Top matches to act on" }).getByRole("listitem")).toHaveCount(2)
  await shot(page, "phone-dashboard")
  await accessible(page, "phone-dashboard-dark")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  await page.getByRole("link", { name: "Profile", exact: true }).click()
  await page.getByRole("tab", { name: "CV & data" }).click()
  await page.getByRole("button", { name: "Delete extracted details" }).click()
  await shot(page, "phone-confirm")
  const destroy = page.getByRole("button", { name: "Delete details" })
  await expect(destroy).toHaveAttribute("data-variant", "destructive")
  await destroy.click()
  await expect(page).toHaveURL(/\/onboarding\/cv/)
})

test("CV review: consent, review, mark done, delete", async ({ page }) => {
  await signIn(page)
  await page.getByRole("textbox", { name: "6-digit code" }).fill("123456")
  await onboard(page)

  await page.getByRole("link", { name: "CV review", exact: true }).click()
  const submit = page.getByRole("button", { name: "Review my CV" })
  await expect(submit).toBeDisabled()
  await shot(page, "cv-upload")
  await accessible(page, "cv-upload")
  await page.getByLabel("CV file").setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 sample") })
  await expect(submit).toBeDisabled()
  await page.getByRole("checkbox").check()
  await submit.click()

  await expect(page.getByRole("region", { name: "Summary" })).toBeVisible()
  await expect(page.getByText("1 of 2 reviews left today")).toBeVisible()
  await shot(page, "cv-results")
  await accessible(page, "cv-results")
  await page.getByRole("button", { name: /^Mark as done: 6 of 9/ }).click()
  await expect(page.getByRole("progressbar", { name: "Improvements done" })).toHaveAttribute("aria-valuenow", "1")
  await page.reload()
  await expect(page.getByRole("article", { name: /^Done: 6 of 9/ })).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await shot(page, "cv-phone")

  await page.getByRole("button", { name: "Delete review" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete review" }).click()
  await expect(page.getByRole("heading", { name: "Upload your CV" })).toBeVisible()
})

test("AI buttons are disabled with a reset time once used up", async ({ page }) => {
  await signIn(page)
  await page.getByRole("textbox", { name: "6-digit code" }).fill("123456")
  await onboard(page)
  await page.evaluate(() => localStorage.setItem("jt-mock-scenario", "ai-spent"))
  await page.goto("/settings")
  await expect(page.getByRole("button", { name: "Write with AI" })).toBeDisabled()
  await expect(page.getByText("Write with AI: No uses left today. Available again in 5 h 12 min.")).toBeVisible()
  await page.getByRole("tab", { name: "Job preferences" }).click()
  await expect(page.getByRole("button", { name: "Suggest titles from my CV" })).toBeDisabled()
  await page.goto("/onboarding/cv?replace=1")
  for (const box of await page.getByRole("checkbox").all()) await box.check()
  await expect(page.getByRole("button", { name: "Choose a file" })).toBeDisabled()
  await expect(page.getByRole("link", { name: "Fill in manually" }).or(page.getByRole("button", { name: "Fill in manually" })).first()).toBeVisible()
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
