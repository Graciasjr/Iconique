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

const json = (body: unknown, init: ResponseInit = {}) =>
  Response.json(body, { ...init, headers: { "access-control-allow-origin": "*", ...init.headers } })

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === "/api/health") return json({ ok: true, version: __ICONIQUE_VERSION__ })
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/r/")) {
      return json({ error: "Not found" }, { status: 404 })
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
