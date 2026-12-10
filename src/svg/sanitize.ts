import type { XastChild, XastElement, XastParent } from "svgo/browser"

/**
 * What an icon may contain: shapes, groups and paint servers. Anything else (scripts, `foreignObject`, images,
 * text, animation, `use`, `style`…) is removed, with a warning.
 */
export const ALLOWED_ELEMENTS = new Set([
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "rect",
  "defs",
  "clipPath",
  "mask",
  "linearGradient",
  "radialGradient",
  "stop",
])

const ALLOWED_ATTRIBUTES = new Set([
  "xmlns",
  "viewBox",
  "width",
  "height",
  "id",
  "d",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "points",
  "transform",
  "fill",
  "fill-rule",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "opacity",
  "clip-path",
  "clip-rule",
  "mask",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "clipPathUnits",
  "maskUnits",
  "maskContentUnits",
  "vector-effect",
])

/** Attributes that point somewhere: only to an element of the icon itself (`url(#id)`). */
const REFERENCES = new Set(["fill", "stroke", "clip-path", "mask"])

const isLocalReference = (value: string) => !/url\(/i.test(value) || /^url\(\s*#[\w-]+\s*\)$/i.test(value.trim())

/** Removes what an icon may not contain, in place; returns what was removed (deduplicated, for the editor). */
export function sanitize(root: XastParent): string[] {
  const removed = new Set<string>()
  const visit = (parent: XastParent) => {
    parent.children = parent.children.filter((child: XastChild) => {
      if (child.type === "text") return child.value.trim() === ""
      if (child.type !== "element") return false
      if (!ALLOWED_ELEMENTS.has(child.name)) {
        removed.add(`<${child.name}>`)
        return false
      }
      cleanAttributes(child, removed)
      visit(child)
      return true
    })
  }
  visit(root)
  return [...removed]
}

function cleanAttributes(element: XastElement, removed: Set<string>) {
  for (const [name, value] of Object.entries(element.attributes)) {
    const allowed =
      ALLOWED_ATTRIBUTES.has(name) && (!REFERENCES.has(name) || isLocalReference(value)) && !/javascript:/i.test(value)
    if (!allowed) {
      delete element.attributes[name]
      // Editors' metadata isn't worth a warning.
      if (!/^(data-|sketch:|inkscape:|sodipodi:|xmlns:|xml:|class$|style$)/.test(name)) removed.add(name)
    }
  }
}
