import { toComponent, type IconSource } from "./component"

/** Where the registry is served: the Worker's origin (`https://iconique….workers.dev`). */
export type RegistryContext = { origin: string }

export const ITEM_SCHEMA = "https://ui.shadcn.com/schema/registry-item.json"
export const REGISTRY_SCHEMA = "https://ui.shadcn.com/schema/registry.json"

export type IconItemInput = Omit<IconSource, "url"> & { label: string }
export type PackInput = { name: string; label: string; description?: string; icons: string[] }

export const iconUrl = (context: RegistryContext, name: string) => `${context.origin}/icons/${name}`
export const itemUrl = (context: RegistryContext, name: string) => `${context.origin}/r/${name}.json`
export const versionUrl = (context: RegistryContext, name: string, version: number) =>
  `${context.origin}/r/versions/${name}/${version}.json`

/** The path an icon installs at, under the project's root (`src/` too when the project uses it: shadcn decides). */
export const iconTarget = (name: string) => `components/icons/${name}.tsx`

/** An icon's `registry-item.json`: one self-contained component file. */
export function toIconItem(context: RegistryContext, icon: IconItemInput) {
  return {
    $schema: ITEM_SCHEMA,
    name: icon.name,
    type: "registry:component",
    title: icon.label,
    description: `${icon.label} icon (${icon.style}), version ${icon.version}.`,
    files: [
      {
        path: `icons/${icon.name}.tsx`,
        type: "registry:component",
        target: iconTarget(icon.name),
        content: toComponent({ ...icon, url: iconUrl(context, icon.name) }),
      },
    ],
    meta: { iconique: { version: icon.version, style: icon.style } },
  }
}

/** A pack's `registry-item.json`: nothing but its icons, as dependencies (full URLs: no `components.json` needed). */
export function toPackItem(context: RegistryContext, pack: PackInput) {
  return {
    $schema: ITEM_SCHEMA,
    name: pack.name,
    type: "registry:item",
    title: pack.label,
    description: pack.description || `${pack.label}: ${pack.icons.length} icons.`,
    registryDependencies: pack.icons.map((name) => itemUrl(context, name)),
  }
}

/** `registry.json`: every icon and pack (without their files). */
export function toRegistry(
  context: RegistryContext,
  icons: { name: string; label: string; style: string }[],
  packs: { name: string; label: string; description?: string }[]
) {
  return {
    $schema: REGISTRY_SCHEMA,
    name: "iconique",
    homepage: context.origin,
    items: [
      ...icons.map((icon) => ({ name: icon.name, type: "registry:component", title: icon.label, description: `${icon.label} icon (${icon.style}).` })),
      ...packs.map((pack) => ({ name: pack.name, type: "registry:item", title: pack.label, description: pack.description ?? "" })),
    ],
  }
}
