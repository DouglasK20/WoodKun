import { describe, expect, it } from "vitest"

import { copyTitle } from "../copyTitle"

describe("copyTitle", () => {
  it("acrescenta (cópia) ao título", () => {
    expect(copyTitle("Quarto", new Set(["Quarto"]))).toBe("Quarto (cópia)")
  })

  it("numera quando a cópia já existe no projeto", () => {
    expect(copyTitle("Quarto", new Set(["Quarto", "Quarto (cópia)"]))).toBe("Quarto (cópia 2)")
    expect(copyTitle("Quarto", new Set(["Quarto (cópia)", "Quarto (cópia 2)"]))).toBe("Quarto (cópia 3)")
  })

  it("duplicar uma cópia não empilha sufixos", () => {
    expect(copyTitle("Quarto (cópia)", new Set(["Quarto", "Quarto (cópia)"]))).toBe("Quarto (cópia 2)")
    expect(copyTitle("Quarto (cópia 2)", new Set(["Quarto (cópia)", "Quarto (cópia 2)"]))).toBe("Quarto (cópia 3)")
  })

  it("corta o título para caber no limite de 255 caracteres", () => {
    const title = copyTitle("a".repeat(255), new Set())
    expect(title).toHaveLength(255)
    expect(title.endsWith(" (cópia)")).toBe(true)
  })
})
