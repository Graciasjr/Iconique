import path from "node:path"

import { expect, newAccount, test } from "./fixtures"

const file = (name: string) => path.join(import.meta.dirname, "files", name)
const unique = (name: string) => `${name}-${crypto.randomUUID().slice(0, 6)}`

test("an editor imports a Figma SVG; it shows in the catalog with its install command and code", async ({ page }) => {
  const editor = await newAccount("Ada")
  await editor.makeEditor()
  await editor.signIn(page)
  await page.goto("/import")
  const name = unique("box-plus")

  await page.getByLabel("SVG files").setInputFiles(file("figma-plus.svg"))
  const draft = page.locator("[data-draft]")
  await expect(draft).toHaveCount(1)
  await expect(draft.getByLabel("Name")).toHaveValue("figma-plus")
  await draft.getByLabel("Name").fill(name)
  await expect(draft.getByText("New icon: v1")).toBeVisible()
  await draft.getByLabel("Label").fill("Box plus")
  await draft.getByLabel("Tags (comma separated)").fill("add, square")
  // Normalized: outline, the 1.5 stroke of a 20 grid becomes 1.8.
  await expect(draft.getByText("outline")).toBeVisible()
  await expect(draft.getByText("stroke 1.8")).toBeVisible()
  await draft.getByRole("button", { name: "Publish" }).click()
  await expect(page.getByText(`${name} v1 published`)).toBeVisible()
  await expect(draft).toHaveCount(0)

  // In the catalog, searchable by tag.
  await page.getByRole("link", { name: "Icons", exact: true }).click()
  await page.getByLabel("Search icons").fill("square")
  const tile = page.getByRole("link", { name })
  await expect(tile).toBeVisible()
  await tile.click()

  await expect(page.getByRole("heading", { name: "Box plus" })).toBeVisible()
  await expect(page.getByText(`@iconique/${name} · outline · v1`)).toBeVisible()
  const origin = new URL(page.url()).origin
  await expect(page.getByText(`npx shadcn add ${origin}/r/${name}.json`)).toBeVisible()
  const code = page.getByRole("region", { name: "Code" })
  await expect(code).toContainText(`export function BoxPlus`)
  await expect(code).toContainText("{ strokeWidth = 1.8, ...props }: IconProps")
  await expect(page.locator("[data-preview-surface] [data-icon-preview]")).toHaveCount(5)
})

test("a pasted SVG publishes a new version; deprecated, an icon leaves the catalog", async ({ page }) => {
  const editor = await newAccount("Ada")
  await editor.makeEditor()
  const name = unique("star")
  await editor.pb.send("/api/iconique/publish", {
    method: "POST",
    body: { name, label: "Star", style: "outline", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v16H4z"/></svg>' },
  })
  await editor.signIn(page)
  await page.goto(`/icons/${name}`)
  await page.getByRole("link", { name: "Publish a new version" }).click()
  await expect(page.getByText(`A new version of ${name}.`)).toBeVisible()

  await page.getByLabel(/Or paste an SVG/).fill(await (await import("node:fs/promises")).readFile(file("star.svg"), "utf8"))
  await page.getByRole("button", { name: "Add" }).click()
  const draft = page.locator("[data-draft]")
  await expect(draft.getByText("New version of Star: v2")).toBeVisible()
  await draft.getByLabel("Notes").fill("A real star")
  await draft.getByRole("button", { name: "Publish" }).click()
  await expect(page.getByText(`${name} v2 published`)).toBeVisible()

  await page.goto(`/icons/${name}`)
  await expect(page.getByText(`@iconique/${name} · outline · v2`)).toBeVisible()
  const versions = page.getByLabel("Versions")
  await expect(versions.getByText("A real star")).toBeVisible()
  await versions.getByRole("button", { name: "v1" }).click()
  await expect(page.getByText(`@iconique/${name} · outline · v1 (latest: v2)`)).toBeVisible()

  await page.getByLabel("Deprecated (hidden from the catalog; installed copies keep working)").click()
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Saved")).toBeVisible()
  await page.goto("/")
  await page.getByLabel("Search icons").fill(name)
  await expect(page.getByText("0 icons")).toBeVisible()
})

test("an editor makes a pack and adds icons; anyone sees it with its install command", async ({ page }) => {
  const editor = await newAccount("Ada")
  await editor.makeEditor()
  const icon = unique("heart")
  await editor.pb.send("/api/iconique/publish", {
    method: "POST",
    body: { name: icon, label: "Heart", style: "solid", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16v16H4z"/></svg>' },
  })
  await editor.signIn(page)
  await page.goto("/packs")
  const label = `Pack ${crypto.randomUUID().slice(0, 6)}`
  await page.getByLabel("New pack").fill(label)
  const packName = await page.getByLabel("Name").inputValue()
  await page.getByRole("button", { name: "Create" }).click()
  await expect(page.getByRole("heading", { name: label })).toBeVisible()

  await page.getByLabel("Find icons to add").fill(icon)
  await page.getByRole("button", { name: `Add ${icon}` }).click()
  await expect(page.getByLabel("Pack icons").getByRole("link", { name: icon })).toBeVisible()
  await expect(page.getByText(`@iconique/${packName} · 1 icon`)).toBeVisible()

  // A visitor.
  const visitor = await (await page.context().browser()!.newContext({ baseURL: new URL(page.url()).origin })).newPage()
  await visitor.goto(`/packs/${packName}`)
  await expect(visitor.getByLabel("Pack icons").getByRole("link", { name: icon })).toBeVisible()
  await expect(visitor.getByText(`npx shadcn add ${new URL(page.url()).origin}/r/${packName}.json`)).toBeVisible()
  await expect(visitor.getByLabel("Edit pack")).toHaveCount(0)
})
