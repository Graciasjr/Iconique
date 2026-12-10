import type { RecordModel } from "pocketbase"

import type { IconStyle } from "@/svg/normalize"

import { pb } from "./pocketbase"

/** An icon of the catalog with its latest version's SVG. */
export type Icon = {
  id: string
  name: string
  label: string
  tags: string[]
  aliases: string[]
  style: IconStyle
  latest: number
  deprecated: boolean
  svg: string
}

export type IconVersion = { id: string; version: number; svg: string; notes: string; created: string }

export type Pack = { id: string; name: string; label: string; description: string; icons: string[] }

const list = (value: unknown) => (Array.isArray(value) ? value.map(String) : [])

const toIcon = (record: RecordModel, svg: string): Icon => ({
  id: record.id,
  name: record.name,
  label: record.label,
  tags: list(record.tags),
  aliases: list(record.aliases),
  style: record.style,
  latest: record.latest,
  deprecated: !!record.deprecated,
  svg,
})

const toPack = (record: RecordModel): Pack => ({
  id: record.id,
  name: record.name,
  label: record.label,
  description: record.description ?? "",
  icons: list(record.icons),
})

/** Every icon with its latest SVG (one request: the latest versions, their icon expanded). */
export async function fetchIcons(): Promise<Icon[]> {
  const versions = await pb.collection("iconique_icon_versions").getFullList({ filter: "version = icon.latest", expand: "icon" })
  return versions
    .flatMap((version) => (version.expand?.icon ? [toIcon(version.expand.icon as RecordModel, version.svg)] : []))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function fetchIcon(name: string): Promise<{ icon: Icon; versions: IconVersion[] } | null> {
  const records = await pb.collection("iconique_icons").getList(1, 1, { filter: pb.filter("name = {:name}", { name }) })
  const record = records.items[0]
  if (!record) return null
  const versions = await pb
    .collection("iconique_icon_versions")
    .getFullList({ filter: pb.filter("icon = {:id}", { id: record.id }), sort: "-version" })
  return {
    icon: toIcon(record, versions[0]?.svg ?? ""),
    versions: versions.map((v) => ({ id: v.id, version: v.version, svg: v.svg, notes: v.notes ?? "", created: v.created })),
  }
}

export async function fetchPacks(): Promise<Pack[]> {
  return (await pb.collection("iconique_packs").getFullList({ sort: "name" })).map(toPack)
}

export type PublishInput = {
  name: string
  svg: string
  label?: string
  style?: IconStyle
  tags?: string[]
  aliases?: string[]
  notes?: string
}

/** Publishes a version (the first one creates the icon): `{ name, version }`. Editors only. */
export const publishIcon = (input: PublishInput) =>
  pb.send<{ icon: string; name: string; version: number }>("/api/iconique/publish", { method: "POST", body: input })

export const updateIcon = (id: string, patch: Partial<Pick<Icon, "label" | "tags" | "aliases" | "style" | "deprecated">>) =>
  pb.collection("iconique_icons").update(id, patch)

export const createPack = (pack: Omit<Pack, "id">) => pb.collection("iconique_packs").create(pack).then(toPack)
export const updatePack = (id: string, patch: Partial<Omit<Pack, "id" | "name">>) =>
  pb.collection("iconique_packs").update(id, patch).then(toPack)
export const deletePack = (id: string) => pb.collection("iconique_packs").delete(id)

/** Search: name, label, tags and aliases. */
export function matches(icon: Icon, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const haystack = [icon.name, icon.label, ...icon.tags, ...icon.aliases].join(" ").toLowerCase()
  return words.every((word) => haystack.includes(word))
}
