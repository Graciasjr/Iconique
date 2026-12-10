import { cn } from "cn"
import type { CSSProperties } from "react"

/**
 * Draws a stored SVG safely: as a CSS mask (an image never runs anything), painted with the text color like the
 * installed component. `strokeWidth` rewrites the root's width for the preview.
 */
export function IconPreview({
  svg,
  strokeWidth,
  className,
  label,
  size,
}: {
  svg: string
  strokeWidth?: number
  /** In px (else the class sets it). */
  size?: number
  className?: string
  /** For assistive technologies; decorative without. */
  label?: string
}) {
  const source = strokeWidth === undefined ? svg : svg.replace(/^(<svg[^>]*?)stroke-width="[^"]*"/, `$1stroke-width="${strokeWidth}"`)
  // currentColor means nothing in an image: black in the mask, the color comes from the background.
  const url = `url("data:image/svg+xml,${encodeURIComponent(source.replaceAll("currentColor", "#000"))}")`
  const style: CSSProperties = { maskImage: url, WebkitMaskImage: url, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center", ...(size && { width: size, height: size }) }
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-icon-preview
      className={cn("inline-block size-6 shrink-0 bg-current", className)}
      style={style}
    />
  )
}
