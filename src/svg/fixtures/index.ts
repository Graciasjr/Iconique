/** SVGs as they come: from Lucide, from Figma ("Copy as SVG"), from Illustrator, and hostile ones. */
export const LUCIDE_STAR = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/><circle cx="12" cy="12" r="3"/></svg>`

/** Figma, 20 × 20 frame, 1.5 strokes in a fixed color. */
export const FIGMA_20 = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10 2V18M2 10H18" stroke="#1E1E1E" stroke-width="1.5" stroke-linecap="round"/>
<rect x="4" y="4" width="12" height="12" rx="2" stroke="#1E1E1E" stroke-width="1.5"/>
</svg>`

/** Illustrator: classes in a <style>, a title, two colors, 32 × 32. */
export const ILLUSTRATOR_32 = `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE svg><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><style>.a{fill:#f00}.b{fill:#00f}</style></defs><title>Badge</title><circle class="a" cx="16" cy="16" r="12"/><rect class="b" x="12" y="12" width="8" height="8"/></svg>`

/** No viewBox, only a size; a wide drawing (centered vertically in the grid). */
export const WIDE_48x24 = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="24"><path d="M0 0h48v24H0z" fill="black"/></svg>`

export const HOSTILE = `<svg viewBox="0 0 24 24" onload="alert(1)" xmlns:xlink="http://www.w3.org/1999/xlink"><script>alert(1)</script><a href="javascript:alert(1)"><path d="M0 0h24v24z"/></a><path d="M2 2h4v4z" fill="url(https://evil.test/x#p)"/><path d="M8 8h4v4z" style="fill:red;background:url(https://evil.test)"/><foreignObject><div>x</div></foreignObject><image href="https://evil.test/x.png"/><use xlink:href="https://evil.test/s.svg#i"/><animate attributeName="d"/></svg>`

/** Figma's export of an 18 × 18 frame: the drawing in a <g clip-path> around a white rectangle the frame's size. */
export const FIGMA_CLIPPED_18 = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_528_2843)">
<path d="M16.5 9C16.5 13.1421 13.1421 16.5 9 16.5C4.85786 16.5 1.5 13.1421 1.5 9C1.5 4.85786 4.85786 1.5 9 1.5C13.1421 1.5 16.5 4.85786 16.5 9Z" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="#4A4A4A"/>
<path d="M9 4.5V9L12 10.5" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke="#4A4A4A"/>
</g>
<defs>
<clipPath id="clip0_528_2843">
<rect width="18" height="18" fill="white"/>
</clipPath>
</defs>
</svg>`

/** A clip that does cut the drawing: it stays. */
export const CLIPPED_HALF = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g clip-path="url(#c)"><path d="M2 2h20v20H2z" fill="#000"/></g><defs><clipPath id="c"><rect width="12" height="24"/></clipPath></defs></svg>`
