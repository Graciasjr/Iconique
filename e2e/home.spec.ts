import { expect, newAccount, test } from "./fixtures"

test("the home page shows the registry, its version, and a sign-in", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Icons for shadcn/ui projects" })).toBeVisible()
  await expect(page.getByText("npx shadcn add @iconique/star")).toBeVisible()
  await expect(page.getByRole("link", { name: "Import" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible()
})

test("the Worker answers its API next to the app", async ({ request }) => {
  const health = await request.get("/api/health")
  expect(health.ok()).toBe(true)
  expect(await health.json()).toMatchObject({ ok: true, version: expect.any(String) })
  expect((await request.get("/r/star.json")).status()).toBe(404)
})

test("a signed-in account sees its name; an editor its badge", async ({ page, browser, baseURL }) => {
  const reader = await newAccount("Reader")
  await reader.signIn(page)
  await page.goto("/")
  await expect(page.getByText("Reader")).toBeVisible()
  await expect(page.getByText("Editor")).toHaveCount(0)

  // Another browser, another account.
  const editor = await newAccount("Ada")
  await editor.makeEditor()
  const other = await (await browser.newContext({ baseURL })).newPage()
  await editor.signIn(other)
  await other.goto("/")
  await expect(other.getByText("Ada")).toBeVisible()
  await expect(other.getByText("Editor")).toBeVisible()
  await expect(other.getByRole("link", { name: "Import" })).toBeVisible()

  await other.getByRole("button", { name: "Sign out" }).click()
  await expect(other.getByRole("button", { name: "Sign in with Google" })).toBeVisible()
})
