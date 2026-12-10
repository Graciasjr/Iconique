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
