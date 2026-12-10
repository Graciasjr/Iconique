import { optimize, type XastElement, type XastRoot } from "svgo/browser"

/** The `<svg>` element of an SVG string, as SVGO's tree (no change made to it). */
export function parseSvg(svg: string): XastElement {
  let tree: XastElement | undefined
  optimize(svg, {
    plugins: [
      {
        name: "iconique-read",
        fn: (root: XastRoot) => {
          tree = root.children.find((child): child is XastElement => child.type === "element" && child.name === "svg")
          return null
        },
      },
    ],
  })
  if (!tree) throw new Error("Not an SVG: no <svg> element.")
  return tree
}
