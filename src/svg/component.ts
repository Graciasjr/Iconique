import type { XastElement } from "svgo/browser"

import { componentName } from "./names"
import type { IconStyle } from "./normalize"
import { parseSvg } from "./parse"

export type IconSource = {
  name: string
  version: number
  /** The normalized SVG (`processSvg`). */
  svg: string
  style: IconStyle
  strokeWidth: number | null
  /** The icon's page, in the file's comment. */
  url: string
}

/** `stroke-linecap` → `strokeLinecap`; SVG's camelCase attributes stay. */
const jsxName = (name: string) => name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

const jsxValue = (value: string) => (value.includes('"') ? `{${JSON.stringify(value)}}` : `"${value}"`)

const attributes = (element: XastElement) =>
  Object.entries(element.attributes).map(([name, value]) => `${jsxName(name)}=${jsxValue(value)}`)

function jsx(element: XastElement, indent: string): string {
  const open = [element.name, ...attributes(element)].join(" ")
  const children = element.children.filter((child): child is XastElement => child.type === "element")
  if (children.length === 0) return `${indent}<${open} />`
  return [`${indent}<${open}>`, ...children.map((child) => jsx(child, `${indent}  `)), `${indent}</${element.name}>`].join("\n")
}

/**
 * The file an icon installs as (`components/icons/<name>.tsx`): a self-contained React component, its SVG inline,
 * with Lucide's API (`className`, `strokeWidth`, any SVG prop). No dependency, no shared file.
 */
export function toComponent(icon: IconSource): string {
  const svg = parseSvg(icon.svg)
  const root = svg.attributes
  const outline = icon.style === "outline"
  const props = [
    `xmlns="http://www.w3.org/2000/svg"`,
    `viewBox=${jsxValue(root.viewBox ?? "0 0 24 24")}`,
    "width={24}",
    "height={24}",
    `fill=${jsxValue(root.fill ?? (outline ? "none" : "currentColor"))}`,
    ...(outline ? [`stroke=${jsxValue(root.stroke ?? "currentColor")}`] : []),
    ...(outline && icon.strokeWidth !== null ? ["strokeWidth={strokeWidth}"] : []),
    ...(root["stroke-linecap"] ? [`strokeLinecap=${jsxValue(root["stroke-linecap"])}`] : []),
    ...(root["stroke-linejoin"] ? [`strokeLinejoin=${jsxValue(root["stroke-linejoin"])}`] : []),
    `aria-hidden="true"`,
    "{...props}",
  ]
  const children = svg.children
    .filter((child): child is XastElement => child.type === "element")
    .map((child) => jsx(child, "      "))
  const name = componentName(icon.name)
  const parameters = outline && icon.strokeWidth !== null ? `{ strokeWidth = ${icon.strokeWidth}, ...props }: IconProps` : "props: IconProps"
  return [
    `import type { SVGProps } from "react"`,
    "",
    "export type IconProps = SVGProps<SVGSVGElement> & { strokeWidth?: number | string }",
    "",
    `/** ${icon.name} — Iconique v${icon.version} (${icon.url}) */`,
    `export function ${name}(${parameters}) {`,
    "  return (",
    `    <svg`,
    ...props.map((prop) => `      ${prop}`),
    "    >",
    ...children,
    "    </svg>",
    "  )",
    "}",
    "",
  ].join("\n")
}
