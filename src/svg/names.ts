/** An icon's or a pack's name: kebab-case, served at `/r/<name>.json` (`registry`, `index`, `versions`, `all` are taken). */
export const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const RESERVED_NAMES = ["registry", "index", "versions", "all"]

/** Why a name can't be used, or null. */
export function nameError(name: string): string | null {
  if (!name) return "A name is required."
  if (name.length > 64) return "64 characters at most."
  if (!NAME_PATTERN.test(name)) return "Use lowercase letters, digits and dashes (wallet-card)."
  if (RESERVED_NAMES.includes(name)) return `"${name}" is reserved by the registry.`
  return null
}

/** A name from a file name or a label: `Wallet Card.svg` → `wallet-card`. */
export function toName(text: string): string {
  return text
    .replace(/\.svg$/i, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    // A word all in capitals is one word (`Assistant PME` → `assistant-pme`); in a camelCase word, capitals in a row
    // are words of one letter, as Lucide names them (`ArrowDownAZ` → `arrow-down-a-z`).
    .split(/([^A-Za-z0-9]+)/)
    .map((word) =>
      /^[A-Z0-9]+$/.test(word) ? word : word.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])(?=[A-Z])/g, "$1-")
    )
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/, "")
}

/** The exported component: PascalCase + `Icon` (`wallet-card` → `WalletCardIcon`), as Octogone names Lucide's. */
export function componentName(name: string): string {
  const pascal = name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")
  // An identifier can't start with a digit.
  return `${/^[0-9]/.test(pascal) ? "I" : ""}${pascal}Icon`
}
