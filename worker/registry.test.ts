import { describe, expect, it } from "vitest"

import { HOSTILE, LUCIDE_STAR } from "../src/svg/fixtures"
import { handleRegistry } from "./registry"
import type { IconRecord, Store, VersionRecord } from "./store"

const star: IconRecord = { id: "i1", name: "star", label: "Star", tags: ["fav"], aliases: [], style: "outline", latest: 2, deprecated: false }
const old: IconRecord = { id: "i2", name: "old", label: "Old", tags: null, aliases: null, style: "solid", latest: 1, deprecated: true }
const versions: VersionRecord[] = [
  { id: "v1", icon: "i1", version: 1, svg: '<svg viewBox="0 0 24 24"><path d="M0 0h1v1z" stroke="#000"/></svg>', notes: "", created: "" },
  { id: "v2", icon: "i1", version: 2, svg: LUCIDE_STAR, notes: "", created: "" },
  // Stored before any check: served clean all the same.
  { id: "v3", icon: "i2", version: 1, svg: HOSTILE, notes: "", created: "" },
]
const icons = [star, old]
const packs = [{ id: "p1", name: "pack-pme", label: "PME", description: "", icons: ["i2", "i1"] }]

const store: Store = {
  icon: async (name) => icons.find((icon) => icon.name === name) ?? null,
  version: async (iconId, version) => versions.find((v) => v.icon === iconId && v.version === version) ?? null,
  pack: async (name) => packs.find((pack) => pack.name === name) ?? null,
  latest: async () => icons.map((icon) => ({ icon, version: versions.find((v) => v.icon === icon.id && v.version === icon.latest)! })),
  packs: async () => packs,
  iconsById: async (ids) => ids.flatMap((id) => icons.find((icon) => icon.id === id) ?? []),
}

const get = async (path: string) => {
  const response = (await handleRegistry(new URL(`https://iconique.test${path}`), store))!
  return { response, body: (await response.json()) as Record<string, any> }
}

describe("registry routes", () => {
  it("serves an icon's latest version, and any version for good", async () => {
    const latest = await get("/r/star.json")
    expect(latest.body).toMatchObject({ name: "star", type: "registry:component", meta: { iconique: { version: 2 } } })
    expect(latest.body.files[0].content).toContain("export function StarIcon({ strokeWidth = 2, ...props }")
    expect(latest.response.headers.get("cache-control")).toBe("public, max-age=60")
    expect(latest.response.headers.get("access-control-allow-origin")).toBe("*")

    const first = await get("/r/versions/star/1.json")
    expect(first.body.meta.iconique.version).toBe(1)
    expect(first.response.headers.get("cache-control")).toContain("immutable")
  })

  it("serves a pack with its icons as URLs, and the registry without deprecated icons", async () => {
    const pack = await get("/r/pack-pme.json")
    expect(pack.body.registryDependencies).toEqual(["https://iconique.test/r/old.json", "https://iconique.test/r/star.json"])
    const registry = await get("/r/registry.json")
    expect(registry.body.items.map((item: { name: string }) => item.name)).toEqual(["star", "pack-pme"])
  })

  it("sanitizes again what it serves, and gives Octogone the catalog", async () => {
    const hostile = await get("/r/old.json")
    expect(hostile.body.files[0].content).not.toMatch(/script|evil|onload/)
    const catalog = await get("/api/catalog.json")
    expect(catalog.body.icons.map((icon: { name: string }) => icon.name)).toEqual(["star", "old"])
    expect(catalog.body.icons[0]).toMatchObject({ version: 2, style: "outline", strokeWidth: 2, tags: ["fav"], deprecated: false })
    expect(catalog.body.icons[1].svg).not.toMatch(/script|evil/)
    expect(catalog.body.icons[0].componentName).toBe("StarIcon")
    expect(catalog.body.packs).toEqual([{ name: "pack-pme", label: "PME", icons: ["old", "star"] }])
  })

  it("gives Octogone an older version's drawing, for good", async () => {
    const first = await get("/api/versions/star/1.json")
    expect(first.body).toMatchObject({ name: "star", version: 1, componentName: "StarIcon", style: "outline" })
    expect(first.body.svg).toMatch(/^<svg/)
    expect(first.response.headers.get("cache-control")).toContain("immutable")
    expect((await get("/api/versions/star/7.json")).response.status).toBe(404)
  })

  it("answers 404 for what doesn't exist, nothing for other paths", async () => {
    expect((await get("/r/nope.json")).response.status).toBe(404)
    expect((await get("/r/versions/star/9.json")).response.status).toBe(404)
    expect(await handleRegistry(new URL("https://iconique.test/icons/star"), store)).toBeNull()
  })
})
