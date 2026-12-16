import { describe, expect, it } from "vitest"

import { CLIPPED_HALF, FIGMA_20, FIGMA_CLIPPED_18, HOSTILE, ILLUSTRATOR_32, LUCIDE_STAR, WIDE_48x24 } from "./fixtures"
import { processSvg } from "./pipeline"

const root = (svg: string) => svg.match(/^<svg[^>]*>/)![0]

describe("processSvg", () => {
  it("keeps a Lucide icon as it is: grid, currentColor, its stroke on the root", () => {
    const result = processSvg(LUCIDE_STAR)
    expect(result).toMatchObject({ style: "outline", strokeWidth: 2, warnings: [] })
    expect(root(result.svg)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24">'
    )
    expect(result.svg).not.toMatch(/width="24"|height="24"/)
    expect(result.svg.match(/<path/g)).toHaveLength(2)
  })

  it("scales a Figma icon into the grid, its shapes and its stroke together", () => {
    const result = processSvg(FIGMA_20)
    // 1.5 in a 20 grid: 1.8 in the 24 grid; the color becomes currentColor.
    expect(result).toMatchObject({ style: "outline", strokeWidth: 1.8 })
    expect(result.svg).toContain('stroke-width="1.8"')
    expect(result.svg).not.toMatch(/#1E1E1E|transform|<rect/i)
    // Its own cap stays on the path that has it (caps differ between the shapes).
    expect(result.svg).toContain('stroke-linecap="round" d="M12 2.4v19.2M2.4 12h19.2"')
  })

  it("drops Figma's frame clip, so the shapes take the grid's scale and the stroke stays the root's", () => {
    const result = processSvg(FIGMA_CLIPPED_18)
    // 1.5 in an 18 grid: 2 in the 24 grid; no group left to scale the strokes, no white clip counted as a color.
    expect(result).toMatchObject({ style: "outline", strokeWidth: 2, warnings: [] })
    expect(result.svg).not.toMatch(/clip|transform|<g|<defs|stroke-width="1\.99/)
    expect(result.svg).toContain('<path d="M12 6v6l4 2"/>')
  })

  it("keeps a clip that cuts the drawing", () => {
    expect(processSvg(CLIPPED_HALF).svg).toMatch(/clip-path="url\(#[a-z]+\)"/)
  })

  it("reads classes and styles, merges colors, drops the title, scales 32 to 24", () => {
    const result = processSvg(ILLUSTRATOR_32)
    expect(result.style).toBe("solid")
    expect(root(result.svg)).toBe('<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24">')
    expect(result.svg).not.toMatch(/title|style|class|#f00|#00f/)
    expect(result.warnings).toContain("2 colors became one (currentColor): the icon takes the text color.")
    expect(result.svg).toContain('d="M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18')
  })

  it("centers a drawing that isn't square, with its size as the box when it has no viewBox", () => {
    const result = processSvg(WIDE_48x24)
    // 48 × 24 → 24 × 12, centered: from y = 6 to 18.
    expect(result.svg).toContain('d="M0 6h24v12H0z"')
  })

  it("removes everything an icon may not run, load or point to", () => {
    const result = processSvg(HOSTILE)
    expect(result.svg).not.toMatch(/script|alert|onload|javascript|evil|foreignObject|image|<use|<a[\s>]|animate|xlink/i)
    expect(result.warnings.join(" ")).toMatch(/Removed \(not allowed in an icon\): .*<script>/)
    // The safe shapes stay (merged into one path).
    expect(result.svg).toContain('d="M2 2h4v4zm6 6h4v4z"')
  })

  it("is stable: the normalized SVG goes through unchanged", () => {
    for (const source of [LUCIDE_STAR, FIGMA_20, FIGMA_CLIPPED_18, ILLUSTRATOR_32]) {
      const once = processSvg(source)
      expect(processSvg(once.svg).svg).toBe(once.svg)
    }
  })

  it("refuses what isn't a usable SVG", () => {
    expect(() => processSvg("<div/>")).toThrow("Not an SVG")
    expect(() => processSvg('<svg viewBox="0 0 24 24"><script>x</script></svg>')).toThrow("draws nothing")
    expect(() => processSvg(`<svg>${" ".repeat(300 * 1024)}</svg>`)).toThrow("too large")
  })
})
