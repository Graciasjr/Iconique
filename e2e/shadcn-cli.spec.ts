import { execFile } from "node:child_process"
import { mkdtemp, readFile, rm, symlink, writeFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { promisify } from "node:util"

import { expect, newAccount, test } from "./fixtures"

const run = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, "..")
const bin = (name: string) => path.join(ROOT, "node_modules", ".bin", name)

/** A throwaway React + Tailwind v4 project with shadcn's components.json (this repository's node_modules). */
async function project() {
  const dir = await mkdtemp(path.join(tmpdir(), "iconique-cli-"))
  await symlink(path.join(ROOT, "node_modules"), path.join(dir, "node_modules"), "dir")
  await mkdir(path.join(dir, "src"))
  await writeFile(path.join(dir, "package.json"), JSON.stringify({ name: "cli-test", private: true, type: "module", dependencies: { react: "*" } }))
  await writeFile(path.join(dir, "src", "index.css"), '@import "tailwindcss";\n')
  await writeFile(path.join(dir, "vite.config.ts"), "export default {}\n")
  await writeFile(
    path.join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "es2022",
        module: "esnext",
        moduleResolution: "bundler",
        jsx: "react-jsx",
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: ["react"],
        paths: { "@/*": ["./src/*"] },
      },
      include: ["src"],
    })
  )
  await writeFile(
    path.join(dir, "components.json"),
    JSON.stringify({
      $schema: "https://ui.shadcn.com/schema.json",
      style: "new-york",
      rsc: false,
      tsx: true,
      tailwind: { config: "", css: "src/index.css", baseColor: "neutral", cssVariables: true, prefix: "" },
      aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks" },
      iconLibrary: "lucide",
    })
  )
  return dir
}

test("the shadcn CLI installs an icon and a pack from the registry; the files compile", async ({ baseURL }) => {
  test.setTimeout(120_000)
  const editor = await newAccount("Ada")
  await editor.makeEditor()
  const suffix = crypto.randomUUID().slice(0, 6)
  const publish = (name: string, svg: string, style: string) =>
    editor.pb.send("/api/iconique/publish", { method: "POST", body: { name, label: name, style, svg } })
  await publish(`star-${suffix}`, '<svg viewBox="0 0 20 20"><path d="M2 2h16v16H2z" stroke="#123" stroke-width="1.5" fill="none"/></svg>', "outline")
  await publish(`dot-${suffix}`, '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="red"/></svg>', "solid")
  await editor.pb.collection("iconique_packs").create({
    name: `pack-${suffix}`,
    label: "Pack",
    icons: (await editor.pb.collection("iconique_icons").getFullList({ filter: `name ~ "${suffix}"` })).map((icon) => icon.id),
  })

  const dir = await project()
  try {
    const add = (item: string) => run(bin("shadcn"), ["add", `${baseURL}/r/${item}.json`, "--yes", "--overwrite", "--cwd", dir], { timeout: 60_000 })
    await add(`star-${suffix}`)
    const star = await readFile(path.join(dir, "src", "components", "icons", `star-${suffix}.tsx`), "utf8")
    expect(star).toContain("export function Star")
    expect(star).toContain("{ strokeWidth = 1.8, ...props }")

    await add(`pack-${suffix}`)
    const dot = await readFile(path.join(dir, "src", "components", "icons", `dot-${suffix}.tsx`), "utf8")
    expect(dot).toContain('fill="currentColor"')

    // As a project would use them, strictly typed.
    await writeFile(
      path.join(dir, "src", "app.tsx"),
      `import { Star${suffix.replace(/^./, (c) => c.toUpperCase())}Icon } from "@/components/icons/star-${suffix}"\n` +
        `export const App = () => <Star${suffix.replace(/^./, (c) => c.toUpperCase())}Icon className="size-4" strokeWidth={1.5} />\n`
    )
    await run(bin("tsc"), ["-p", dir], { timeout: 60_000 }).catch((error: { stdout?: string }) => {
      throw new Error(`tsc failed:\n${error.stdout}`)
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
