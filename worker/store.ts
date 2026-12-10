/**
 * Read-only access to Iconique's collections in the shared PocketBase (public rules: no account needed), through
 * its REST API.
 */
export type IconRecord = {
  id: string
  name: string
  label: string
  tags: string[] | null
  aliases: string[] | null
  style: "outline" | "solid"
  latest: number
  deprecated: boolean
}
export type VersionRecord = { id: string; icon: string; version: number; svg: string; notes: string; created: string }
export type PackRecord = { id: string; name: string; label: string; description: string; icons: string[] }

export type Store = {
  icon(name: string): Promise<IconRecord | null>
  version(iconId: string, version: number): Promise<VersionRecord | null>
  pack(name: string): Promise<PackRecord | null>
  /** Every icon with its latest version. */
  latest(): Promise<{ icon: IconRecord; version: VersionRecord }[]>
  packs(): Promise<PackRecord[]>
  iconsById(ids: string[]): Promise<IconRecord[]>
}

/** PocketBase's filter string escaping: values go in double quotes. */
const quote = (value: string | number) => `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`

export function pocketBaseStore(baseUrl: string, fetcher: typeof fetch = fetch): Store {
  const list = async <T>(collection: string, params: Record<string, string>): Promise<T[]> => {
    const items: T[] = []
    for (let page = 1; ; page++) {
      const query = new URLSearchParams({ perPage: "500", page: String(page), skipTotal: "1", ...params })
      const response = await fetcher(`${baseUrl}/api/collections/${collection}/records?${query}`)
      if (!response.ok) throw new Error(`PocketBase ${collection}: ${response.status}`)
      const body = (await response.json()) as { items: T[] }
      items.push(...body.items)
      if (body.items.length < 500) return items
    }
  }
  const first = async <T>(collection: string, filter: string) =>
    (await list<T>(collection, { filter, perPage: "1" }).then((items) => items.slice(0, 1)))[0] ?? null

  return {
    icon: (name) => first<IconRecord>("iconique_icons", `name = ${quote(name)}`),
    version: (iconId, version) => first<VersionRecord>("iconique_icon_versions", `icon = ${quote(iconId)} && version = ${quote(version)}`),
    pack: (name) => first<PackRecord>("iconique_packs", `name = ${quote(name)}`),
    latest: async () => {
      const versions = await list<VersionRecord & { expand?: { icon?: IconRecord } }>("iconique_icon_versions", {
        filter: "version = icon.latest",
        expand: "icon",
        sort: "icon.name",
      })
      return versions.flatMap((version) => (version.expand?.icon ? [{ icon: version.expand.icon, version }] : []))
    },
    packs: () => list<PackRecord>("iconique_packs", { sort: "name" }),
    iconsById: async (ids) => {
      if (ids.length === 0) return []
      const icons = await list<IconRecord>("iconique_icons", { filter: ids.map((id) => `id = ${quote(id)}`).join(" || ") })
      // In the pack's order.
      return ids.flatMap((id) => icons.find((icon) => icon.id === id) ?? [])
    },
  }
}
