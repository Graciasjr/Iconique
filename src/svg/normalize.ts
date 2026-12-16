import type { XastElement, XastParent, XastRoot } from "svgo/browser"

/** The grid every icon is drawn on, like Lucide's. */
export const GRID = 24

export type IconStyle = "outline" | "solid"

/** What `prepare` learnt about the source, for `finalize`. */
export type Prepared = {
  style: IconStyle
  /** The source's stroke width in grid units, when all strokes share one (then the Stroke setting drives it). */
  strokeWidth: number | null
  /** Stroke caps / joins all strokes share (kept as drawn, never invented). */
  linecap: string | null
  linejoin: string | null
  warnings: string[]
}

const PAINT = ["fill", "stroke", "stop-color"] as const
const STROKE_SHARED = ["stroke-width", "stroke-linecap", "stroke-linejoin"] as const
/** Paint a shape inherits from its groups, with SVG's defaults. */
const DEFAULTS: Record<string, string> = {
  fill: "#000",
  stroke: "none",
  "stroke-width": "1",
  "stroke-linecap": "butt",
  "stroke-linejoin": "miter",
}
const INHERITED = Object.keys(DEFAULTS)
const CONTAINERS = new Set(["svg", "g"])
const SHAPES = new Set(["path", "circle", "ellipse", "line", "polyline", "polygon", "rect"])

const elements = (parent: XastParent): XastElement[] =>
  parent.children.flatMap((child) => (child.type === "element" ? [child, ...elements(child)] : []))

const svgOf = (root: XastRoot) => root.children.find((child): child is XastElement => child.type === "element" && child.name === "svg")

const isColor = (value: string) => !["none", "currentColor", "inherit", "transparent"].includes(value) && !/^url\(/i.test(value)

/** The source's box: its `viewBox`, else its width / height, else the grid. */
function sourceBox(svg: XastElement): [number, number, number, number] {
  const box = svg.attributes.viewBox?.trim().split(/[\s,]+/).map(Number)
  if (box?.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0) return box as [number, number, number, number]
  const width = Number.parseFloat(svg.attributes.width ?? "")
  const height = Number.parseFloat(svg.attributes.height ?? "")
  return width > 0 && height > 0 ? [0, 0, width, height] : [0, 0, GRID, GRID]
}

const round = (value: number) => Math.round(value * 1000) / 1000

/**
 * First pass, on the sanitized source: colors become `currentColor` (the icon takes the text color), the stroke
 * settings all strokes share move to the root (so the component's `strokeWidth` drives them), and the drawing is
 * scaled into the 24 × 24 grid, centered (a transform the optimizer then applies to the shapes).
 */
export function prepare(root: XastRoot): Prepared {
  const svg = svgOf(root)
  if (!svg) throw new Error("Not an SVG: no <svg> element.")
  const warnings: string[] = []
  dropFrameClips(svg)

  // Each shape's paint as it is drawn (inherited through its groups, SVG's defaults otherwise), written on the shape
  // itself: the groups and the root no longer paint anything, the root's attributes are rewritten at the end.
  const shapes: XastElement[] = []
  const flatten = (parent: XastElement, inherited: Record<string, string>) => {
    const own = { ...inherited }
    for (const name of INHERITED) {
      if (parent.attributes[name] !== undefined) own[name] = parent.attributes[name]
      if (CONTAINERS.has(parent.name)) delete parent.attributes[name]
    }
    for (const child of parent.children) {
      if (child.type !== "element") continue
      if (CONTAINERS.has(child.name)) flatten(child, own)
      else if (SHAPES.has(child.name)) {
        for (const name of INHERITED) child.attributes[name] ??= own[name]
        shapes.push(child)
      }
    }
  }
  flatten(svg, { ...DEFAULTS })
  const all = elements(svg)
  const isStroked = (shape: XastElement) => shape.attributes.stroke !== "none"
  const strokedShapes = shapes.filter(isStroked)
  const style: IconStyle = strokedShapes.length > 0 ? "outline" : "solid"

  // One color: `currentColor`.
  const colors = new Set<string>()
  for (const element of all) {
    for (const name of PAINT) {
      const value = element.attributes[name]
      if (value && isColor(value)) {
        colors.add(value.toLowerCase())
        element.attributes[name] = "currentColor"
      }
    }
  }
  if (colors.size > 1) warnings.push(`${colors.size} colors became one (currentColor): the icon takes the text color.`)

  // Stroke settings every stroke shares move to the root (where the component's strokeWidth applies).
  const shared: Partial<Record<(typeof STROKE_SHARED)[number], string>> = {}
  for (const name of STROKE_SHARED) {
    const values = new Set(strokedShapes.map((shape) => shape.attributes[name]))
    if (values.size === 1) shared[name] = [...values][0]
    else if (values.size > 1 && name === "stroke-width") {
      warnings.push("Strokes of several widths: the Stroke setting only drives the main one.")
    }
  }
  for (const shape of shapes) {
    for (const name of STROKE_SHARED) {
      // Unstroked shapes don't need stroke settings; stroked ones inherit the shared ones from the root.
      if (!isStroked(shape) || shared[name] !== undefined || shape.attributes[name] === DEFAULTS[name]) delete shape.attributes[name]
    }
  }

  // The shared settings sit on the root while the optimizer scales the drawing (it scales the inherited width too);
  // `finalize` writes the root again.
  if (style === "outline") for (const [name, value] of Object.entries(shared)) svg.attributes[name] = value

  // Rounded rectangles as paths: the optimizer turns the other shapes into paths itself, and only paths take the
  // grid's scale into their coordinates (a scale left on a group would also scale the strokes).
  for (const shape of shapes) if (shape.name === "rect") roundedRectToPath(shape)

  // Into the grid: the drawing scaled and centered.
  const [minX, minY, width, height] = sourceBox(svg)
  const scale = GRID / Math.max(width, height)
  if (minX !== 0 || minY !== 0 || width !== GRID || height !== GRID) {
    const x = round((GRID - width * scale) / 2 - minX * scale)
    const y = round((GRID - height * scale) / 2 - minY * scale)
    svg.children = [{ type: "element", name: "g", attributes: { transform: `translate(${x} ${y}) scale(${scale})` }, children: svg.children }]
  }
  for (const name of ["width", "height", "viewBox"]) delete svg.attributes[name]

  const width0 = shared["stroke-width"]
  return {
    style,
    strokeWidth: style === "outline" && width0 !== undefined ? round(Number.parseFloat(width0) * scale) : null,
    linecap: style === "outline" ? (shared["stroke-linecap"] ?? null) : null,
    linejoin: style === "outline" ? (shared["stroke-linejoin"] ?? null) : null,
    warnings,
  }
}

/** Last pass, after the optimizer: the root's attributes, in a fixed order (same SVG for the same drawing). */
export function finalize(root: XastRoot, prepared: Prepared): void {
  const svg = svgOf(root)
  if (!svg) return
  const attributes: Record<string, string> = { xmlns: "http://www.w3.org/2000/svg", viewBox: `0 0 ${GRID} ${GRID}` }
  if (prepared.style === "outline") {
    attributes.fill = "none"
    attributes.stroke = "currentColor"
    if (prepared.strokeWidth !== null) attributes["stroke-width"] = String(prepared.strokeWidth)
    if (prepared.linecap && prepared.linecap !== "butt") attributes["stroke-linecap"] = prepared.linecap
    if (prepared.linejoin && prepared.linejoin !== "miter") attributes["stroke-linejoin"] = prepared.linejoin
  } else {
    attributes.fill = "currentColor"
  }
  // Children don't repeat what the root says (a width the scale left at 1.999 is the root's 2).
  const same = (name: string, value: string, own: string) =>
    own === value || (name === "stroke-width" && Math.abs(Number.parseFloat(own) - Number.parseFloat(value)) < 0.01)
  for (const element of elements(svg)) {
    for (const [name, value] of Object.entries(attributes)) {
      const own = element.attributes[name]
      if (name !== "xmlns" && name !== "viewBox" && own !== undefined && same(name, value, own)) delete element.attributes[name]
    }
  }
  svg.attributes = attributes
}

/**
 * Clips that cut nothing: Figma wraps an exported icon in `<g clip-path>` around a rectangle the size of the frame.
 * Kept, it stops the optimizer from scaling the shapes (the strokes would scale with the group) and its white
 * rectangle counts as a color. Only a clip on an untransformed element, made of one rectangle covering the whole box.
 */
function dropFrameClips(svg: XastElement) {
  const [minX, minY, width, height] = sourceBox(svg)
  const clips = new Map(elements(svg).filter((element) => element.name === "clipPath" && element.attributes.id).map((clip) => [clip.attributes.id, clip]))
  const covers = (clip: XastElement) => {
    const shapes = clip.children.filter((child): child is XastElement => child.type === "element")
    if (shapes.length !== 1 || clip.attributes.clipPathUnits === "objectBoundingBox" || clip.attributes.transform) return false
    const [rect] = shapes
    if (rect.name !== "rect" || rect.attributes.transform) return false
    const number = (name: string) => Number.parseFloat(rect.attributes[name] ?? "0") || 0
    const [x, y] = [number("x"), number("y")]
    return x <= minX && y <= minY && x + number("width") >= minX + width && y + number("height") >= minY + height
  }
  const dropped = new Set<XastElement>()
  const visit = (parent: XastElement) => {
    for (const child of parent.children) {
      if (child.type !== "element" || child.attributes.transform) continue
      const id = child.attributes["clip-path"]?.match(/^url\(#([^)]+)\)$/)?.[1]
      const clip = id ? clips.get(id) : undefined
      if (clip && covers(clip)) {
        delete child.attributes["clip-path"]
        dropped.add(clip)
      }
      if (CONTAINERS.has(child.name)) visit(child)
    }
  }
  visit(svg)
  if (dropped.size === 0) return
  // Clip paths nothing points to any more go, then the empty <defs>.
  const used = new Set(elements(svg).flatMap((element) => element.attributes["clip-path"]?.match(/#([^)]+)\)/)?.[1] ?? []))
  const prune = (parent: XastParent) => {
    parent.children = parent.children.filter(
      (child) => !(child.type === "element" && dropped.has(child) && !used.has(child.attributes.id))
    )
    for (const child of parent.children) if (child.type === "element") prune(child)
    parent.children = parent.children.filter(
      (child) => !(child.type === "element" && child.name === "defs" && child.children.every((inner) => inner.type !== "element"))
    )
  }
  prune(svg)
}

/** A rectangle with rounded corners as a path (in place); other rectangles are left to the optimizer. */
function roundedRectToPath(rect: XastElement) {
  const number = (name: string) => Number.parseFloat(rect.attributes[name] ?? "0") || 0
  const [x, y, width, height] = [number("x"), number("y"), number("width"), number("height")]
  let rx = rect.attributes.rx !== undefined ? number("rx") : number("ry")
  let ry = rect.attributes.ry !== undefined ? number("ry") : rx
  if (rx <= 0 && ry <= 0) return
  rx = Math.min(rx, width / 2)
  ry = Math.min(ry, height / 2)
  const arc = (dx: number, dy: number) => `a${rx} ${ry} 0 0 1 ${dx} ${dy}`
  rect.name = "path"
  for (const name of ["x", "y", "width", "height", "rx", "ry"]) delete rect.attributes[name]
  rect.attributes.d =
    `M${x + rx} ${y}h${width - 2 * rx}${arc(rx, ry)}v${height - 2 * ry}${arc(-rx, ry)}` +
    `h${-(width - 2 * rx)}${arc(-rx, -ry)}v${-(height - 2 * ry)}${arc(rx, -ry)}z`
}
