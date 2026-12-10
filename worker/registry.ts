import { processSvg } from "../src/svg/pipeline"
import { toIconItem, toPackItem, toRegistry, type RegistryContext } from "../src/svg/registry"
import type { IconRecord, Store, VersionRecord } from "./store"

/** A JSON answer: readable from anywhere (the shadcn CLI, Octogone's editor), cached as long as it can't change. */
export function json(body: unknown, { status = 200, immutable = false } = {}) {
  return Response.json(body, {
    status,
    headers: {
      "access-control-allow-origin": "*",
      // A published version never changes; the latest one and the lists do.
      "cache-control": status !== 200 ? "no-store" : immutable ? "public, max-age=31536000, immutable" : "public, max-age=60",
    },
  })
}

const notFound = (what: string) => json({ error: `${what} not found` }, { status: 404 })

/** An icon version as served: its stored SVG through the pipeline again (nothing reaches a project unchecked). */
function iconItem(context: RegistryContext, icon: IconRecord, version: VersionRecord) {
  const processed = processSvg(version.svg)
  return toIconItem(context, {
    name: icon.name,
    label: icon.label,
    version: version.version,
    svg: processed.svg,
    style: processed.style,
    strokeWidth: processed.strokeWidth,
  })
}

/**
 * The registry (`/r/…`) and Octogone's catalog (`/api/catalog.json`). Returns null for other paths.
 * - `/r/registry.json`: every icon and pack;
 * - `/r/<name>.json`: an icon's latest version, or a pack;
 * - `/r/versions/<name>/<n>.json`: an icon's version (never changes);
 * - `/api/catalog.json`: every icon with its latest SVG (Octogone's Icons window).
 */
export async function handleRegistry(url: URL, store: Store): Promise<Response | null> {
  const context = { origin: url.origin }
  const path = url.pathname

  if (path === "/r/registry.json") {
    const [latest, packs] = await Promise.all([store.latest(), store.packs()])
    const icons = latest.filter(({ icon }) => !icon.deprecated).map(({ icon }) => icon)
    return json(toRegistry(context, icons, packs))
  }

  if (path === "/api/catalog.json") {
    const latest = await store.latest()
    const icons = latest.flatMap(({ icon, version }) => {
      try {
        const processed = processSvg(version.svg)
        return [
          {
            name: icon.name,
            label: icon.label,
            tags: icon.tags ?? [],
            aliases: icon.aliases ?? [],
            style: processed.style,
            version: version.version,
            deprecated: !!icon.deprecated,
            strokeWidth: processed.strokeWidth,
            svg: processed.svg,
          },
        ]
      } catch {
        return []
      }
    })
    return json({ icons })
  }

  const versioned = path.match(/^\/r\/versions\/([a-z0-9-]+)\/([0-9]+)\.json$/)
  if (versioned) {
    const icon = await store.icon(versioned[1])
    const version = icon && (await store.version(icon.id, Number(versioned[2])))
    if (!icon || !version) return notFound("Version")
    return json(iconItem(context, icon, version), { immutable: true })
  }

  const item = path.match(/^\/r\/([a-z0-9-]+)\.json$/)
  if (item) {
    const icon = await store.icon(item[1])
    if (icon) {
      const version = await store.version(icon.id, icon.latest)
      return version ? json(iconItem(context, icon, version)) : notFound("Icon")
    }
    const pack = await store.pack(item[1])
    if (pack) {
      const icons = await store.iconsById(pack.icons)
      return json(toPackItem(context, { ...pack, icons: icons.map((icon) => icon.name) }))
    }
    return notFound("Item")
  }
  return null
}
