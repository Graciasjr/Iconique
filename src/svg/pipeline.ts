import { optimize, type XastRoot } from "svgo/browser"

import { finalize, prepare, type IconStyle, type Prepared } from "./normalize"
import { sanitize } from "./sanitize"

export type ProcessedSvg = {
  /** The normalized SVG: 24 × 24 grid, currentColor, nothing but shapes; the same for the same drawing. */
  svg: string
  style: IconStyle
  /** Stroke width in grid units (the component's default `strokeWidth`), null when strokes differ or for solid. */
  strokeWidth: number | null
  /** What changed that the author should know (colors merged, elements removed…). */
  warnings: string[]
}

/** Largest SVG accepted (a source file; the normalized one is far smaller). */
export const MAX_SOURCE_SIZE = 256 * 1024

/**
 * An SVG as an Iconique icon (V0.1 lot B): sanitized (allow-list), normalized (grid, color, stroke), optimized
 * (SVGO). Pure and synchronous: the same code runs in the app (live preview) and in the Worker (what it serves).
 * Throws on something that isn't a usable SVG.
 */
export function processSvg(source: string): ProcessedSvg {
  if (source.length > MAX_SOURCE_SIZE) throw new Error("This SVG is too large (256 kB at most).")
  if (!/<svg[\s>]/i.test(source)) throw new Error("Not an SVG: no <svg> element.")

  let prepared: Prepared | null = null
  let removed: string[] = []
  const first = optimize(source, {
    plugins: [
      "removeDoctype",
      "removeXMLProcInst",
      "removeComments",
      "removeMetadata",
      "removeEditorsNSData",
      "removeTitle",
      "removeDesc",
      // Class and <style> rules become attributes before anything else reads them.
      { name: "inlineStyles", params: { onlyMatchedOnce: false } },
      "convertStyleToAttrs",
      {
        name: "iconique-prepare",
        fn: (root: XastRoot) => {
          removed = sanitize(root)
          prepared = prepare(root)
          return null
        },
      },
    ],
  }).data
  if (!prepared) throw new Error("Not an SVG.")
  const ready: Prepared = prepared

  const data = optimize(first, {
    multipass: true,
    plugins: [
      {
        name: "preset-default",
        params: { overrides: { convertShapeToPath: { convertArcs: true }, cleanupIds: { minify: true } } },
      },
      { name: "iconique-finalize", fn: (root: XastRoot) => finalize(root, ready) },
      "sortAttrs",
    ],
  }).data

  if (!/<(path|circle|ellipse|line|polyline|polygon|rect)\b/.test(data)) throw new Error("This SVG draws nothing.")
  const warnings = [...ready.warnings]
  if (removed.length > 0) warnings.push(`Removed (not allowed in an icon): ${removed.join(", ")}.`)
  if (/transform="[^"]*scale/.test(data)) warnings.push("Part of the drawing keeps a scale: its strokes may look thicker.")
  return { svg: data, style: ready.style, strokeWidth: ready.strokeWidth, warnings }
}
