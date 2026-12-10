import { describe, expect, it } from "vitest"

import { LUCIDE_STAR } from "./fixtures"
import { processSvg } from "./pipeline"
import { iconTarget, toIconItem, toPackItem, toRegistry, versionUrl } from "./registry"

const context = { origin: "https://iconique.test" }

describe("registry items", () => {
  it("an icon is one component file, installed under components/icons", () => {
    const item = toIconItem(context, { name: "star", label: "Star", version: 3, ...processSvg(LUCIDE_STAR) })
    expect(item).toMatchObject({
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      name: "star",
      type: "registry:component",
      title: "Star",
      meta: { iconique: { version: 3, style: "outline" } },
    })
    expect(item.files).toHaveLength(1)
    expect(item.files[0]).toMatchObject({ path: "icons/star.tsx", type: "registry:component", target: iconTarget("star") })
    expect(item.files[0].content).toContain("export function StarIcon(")
    expect(item).not.toHaveProperty("dependencies")
  })

  it("a pack is its icons as dependencies, by URL", () => {
    expect(toPackItem(context, { name: "pack-pme", label: "Assistant PME", icons: ["star", "wallet-card"] })).toEqual({
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      name: "pack-pme",
      type: "registry:item",
      title: "Assistant PME",
      description: "Assistant PME: 2 icons.",
      registryDependencies: ["https://iconique.test/r/star.json", "https://iconique.test/r/wallet-card.json"],
    })
  })

  it("the registry lists icons and packs; versions have their own URL", () => {
    const registry = toRegistry(context, [{ name: "star", label: "Star", style: "outline" }], [{ name: "pack-pme", label: "PME" }])
    expect(registry).toMatchObject({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "iconique", homepage: context.origin })
    expect(registry.items.map((item) => [item.name, item.type])).toEqual([
      ["star", "registry:component"],
      ["pack-pme", "registry:item"],
    ])
    expect(versionUrl(context, "star", 2)).toBe("https://iconique.test/r/versions/star/2.json")
  })
})
