// The shared PocketBase (Octogone's instance): its schema, hooks and launcher live in octogone-cloud, next to this
// repository (or OCTOGONE_CLOUD_DIR). `npm run pb` runs it like `pnpm pb` there (http://127.0.0.1:8090), with the
// same local data: one instance for both projects, as in production.
import { existsSync } from "node:fs"
import path from "node:path"

export const CLOUD_DIR = path.resolve(import.meta.dirname, "..", process.env.OCTOGONE_CLOUD_DIR ?? "../octogone-cloud")
const LAUNCHER = path.join(CLOUD_DIR, "scripts", "pocketbase.mjs")

if (!existsSync(LAUNCHER)) {
  throw new Error(
    `Iconique uses octogone-cloud's PocketBase (schema and launcher): ${LAUNCHER} not found.\n` +
      "Clone it next to iconique, or set OCTOGONE_CLOUD_DIR."
  )
}

if (process.argv[1] === import.meta.filename) {
  const { runPocketBase } = await import(LAUNCHER)
  const args = process.argv.slice(2)
  const server = await runPocketBase(args, { stdio: "inherit" })
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal))
  server.on("exit", (code) => process.exit(code ?? 0))
}
