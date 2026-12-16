import { describe, expect, it } from "vitest"

import { componentName, nameError, toName } from "./names"

describe("names", () => {
  it("makes a name from a file or a label", () => {
    expect(toName("Wallet Card.svg")).toBe("wallet-card")
    expect(toName("arrowDownAZ")).toBe("arrow-down-a-z")
    expect(toName("Équipe / Membres")).toBe("equipe-membres")
    expect(toName("Assistant PME")).toBe("assistant-pme")
    expect(toName("SVG.svg")).toBe("svg")
  })

  it("checks a name", () => {
    expect(nameError("wallet-card")).toBeNull()
    expect(nameError("Wallet")).toMatch("lowercase")
    expect(nameError("registry")).toMatch("reserved")
    expect(nameError("")).toMatch("required")
  })

  it("names the component like Octogone names Lucide's", () => {
    expect(componentName("wallet-card")).toBe("WalletCardIcon")
    expect(componentName("3d-box")).toBe("I3dBoxIcon")
  })
})
