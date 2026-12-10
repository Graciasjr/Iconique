import { handleRegistry, json } from "./registry"
import { pocketBaseStore } from "./store"

/**
 * Iconique's Worker: the registry (`/r/…`, read by the shadcn CLI) and the API (`/api/…`); every other path is the
 * app's static assets (`wrangler.jsonc`).
 */
export type Env = {
  ASSETS: Fetcher
  /** The shared PocketBase (Octogone's instance). */
  POCKETBASE_URL: string
}

declare const __ICONIQUE_VERSION__: string

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === "/api/health") return json({ ok: true, version: __ICONIQUE_VERSION__ })
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/r/")) {
      if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET" } })
      if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Read only" }, { status: 405 })
      try {
        return (await handleRegistry(url, pocketBaseStore(env.POCKETBASE_URL))) ?? json({ error: "Not found" }, { status: 404 })
      } catch (error) {
        console.error(error)
        return json({ error: "The registry is unavailable" }, { status: 502 })
      }
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
