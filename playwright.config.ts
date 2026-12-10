import { existsSync } from "node:fs"
import path from "node:path"

import { defineConfig, devices } from "@playwright/test"

const PORT = 5197
/** The e2e PocketBase: a fresh instance per run with the shared schema (Octogone's e2e use 8097, its rules 8098). */
export const POCKETBASE_PORT = 8096
export const SUPERUSER = { email: "superuser@iconique.test", password: "superuser-password" }

/** octogone-cloud owns the shared PocketBase's schema and launcher: next to this repository by default. */
const CLOUD_DIR = path.resolve(import.meta.dirname, process.env.OCTOGONE_CLOUD_DIR ?? "../octogone-cloud")
const POCKETBASE_SERVER = path.join(CLOUD_DIR, "e2e", "pocketbase-server.mjs")
if (!existsSync(POCKETBASE_SERVER)) {
  throw new Error(
    `The e2e tests need octogone-cloud (shared PocketBase schema and launcher): ${POCKETBASE_SERVER} not found.\n` +
      "Clone it next to iconique, or set OCTOGONE_CLOUD_DIR."
  )
}

/** End-to-end tests (`e2e/`): `npm run test:e2e`, debug with `npm run test:e2e:ui`. */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Password sign-in on, a superuser (to make editors), data in a temporary folder removed on exit.
      command: `node "${POCKETBASE_SERVER}" ${POCKETBASE_PORT}`,
      env: { POCKETBASE_SUPERUSER: `${SUPERUSER.email}:${SUPERUSER.password}` },
      url: `http://127.0.0.1:${POCKETBASE_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
    },
    {
      command: `npx vite --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: { VITE_POCKETBASE_URL: `http://127.0.0.1:${POCKETBASE_PORT}`, ICONIQUE_POCKETBASE_URL: `http://127.0.0.1:${POCKETBASE_PORT}` },
    },
  ],
})
