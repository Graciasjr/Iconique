import { readFileSync } from "node:fs"
import path from "node:path"

import { cloudflare } from "@cloudflare/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const { version } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf8"))

// The app and the Worker (registry routes, API) in one dev server and one deploy (`wrangler.jsonc`).
// Vitest runs without the Cloudflare plugin (unit tests are plain modules).
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // ICONIQUE_POCKETBASE_URL (e2e): the Worker reads another PocketBase than wrangler.jsonc's.
    ...(process.env.VITEST
      ? []
      : [cloudflare(process.env.ICONIQUE_POCKETBASE_URL ? { config: { vars: { POCKETBASE_URL: process.env.ICONIQUE_POCKETBASE_URL } } } : {})]),
  ],
  define: { __ICONIQUE_VERSION__: JSON.stringify(version) },
  // SVGO alone is ~570 kB (its own chunk, loaded by the icon page and the import).
  build: { chunkSizeWarningLimit: 600 },
  // Octogone's editor is 5173, its portal 5174.
  server: { port: 5175, strictPort: true },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
})
