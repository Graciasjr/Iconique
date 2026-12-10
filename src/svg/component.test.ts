import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

import { createElement, type ComponentType } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"
import { describe, expect, it } from "vitest"

import { toComponent } from "./component"
import { FIGMA_20, ILLUSTRATOR_32, LUCIDE_STAR } from "./fixtures"
import { processSvg } from "./pipeline"

const icon = (name: string, source: string, version = 1) => ({ name, version, url: `https://iconique.test/icons/${name}`, ...processSvg(source) })

/** Compiles the generated file as a project would (strict TSX), then imports its component. */
async function load(code: string, exportName: string) {
  const diagnostics = ts.transpileModule(code, {
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, strict: true },
  })
  expect(diagnostics.diagnostics ?? []).toEqual([])
  const dir = await mkdtemp(path.join(tmpdir(), "iconique-"))
  try {
    const file = path.join(dir, "icon.mjs")
    await writeFile(file, diagnostics.outputText)
    const module = await import(/* @vite-ignore */ pathToFileURL(file).href)
    return module[exportName] as ComponentType<Record<string, unknown>>
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

describe("toComponent", () => {
  it("writes a self-contained component with Lucide's API", () => {
    const code = toComponent(icon("star", LUCIDE_STAR, 2))
    expect(code).toContain('import type { SVGProps } from "react"')
    expect(code).toContain("/** star — Iconique v2 (https://iconique.test/icons/star) */")
    expect(code).toContain("export function StarIcon({ strokeWidth = 2, ...props }: IconProps) {")
    expect(code).toContain("strokeWidth={strokeWidth}")
    expect(code).toContain('strokeLinecap="round"')
    // Only React's types: nothing else to install.
    expect(code.match(/^import /gm)).toHaveLength(1)
  })

  it("renders the normalized SVG; props pass through, the stroke width can change", async () => {
    const StarIcon = await load(toComponent(icon("star", LUCIDE_STAR)), "StarIcon")
    const markup = renderToStaticMarkup(createElement(StarIcon, { className: "size-4 text-primary", strokeWidth: 1.5 }))
    expect(markup).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5"/)
    expect(markup).toContain('class="size-4 text-primary"')
    expect(markup).toContain('aria-hidden="true"')
    expect(markup.match(/<path/g)).toHaveLength(2)
  })

  it("keeps a shape's own attributes in JSX, and a solid icon without strokeWidth", async () => {
    const plus = toComponent(icon("box-plus", FIGMA_20))
    expect(plus).toContain('<path strokeLinecap="round" d="M12 2.4v19.2M2.4 12h19.2" />')
    expect(plus).toContain("{ strokeWidth = 1.8, ...props }")
    const BoxPlusIcon = await load(plus, "BoxPlusIcon")
    expect(renderToStaticMarkup(createElement(BoxPlusIcon))).toContain('stroke-linecap="round"')

    const badge = toComponent(icon("badge", ILLUSTRATOR_32))
    expect(badge).toContain("export function BadgeIcon(props: IconProps) {")
    expect(badge).not.toContain("strokeWidth={")
    const BadgeIcon = await load(badge, "BadgeIcon")
    expect(renderToStaticMarkup(createElement(BadgeIcon))).toContain('fill="currentColor"')
  })
})
