import { describe, expect, it } from "vitest"

import { getProjectStatus } from "../constants"

describe("getProjectStatus", () => {
  it("sem orçamentos", () => {
    expect(getProjectStatus([])).toBe("empty")
  })

  it("em negociação: só rascunhos/enviados (recusados não mudam isso)", () => {
    expect(getProjectStatus(["draft", "sent"])).toBe("negotiating")
    expect(getProjectStatus(["sent", "rejected"])).toBe("negotiating")
  })

  it("fechado parcial: algum aprovado e outros ainda em aberto", () => {
    expect(getProjectStatus(["approved", "draft"])).toBe("partial")
  })

  it("fechado: algum aprovado e nenhum em aberto", () => {
    expect(getProjectStatus(["approved"])).toBe("closed")
    expect(getProjectStatus(["approved", "rejected"])).toBe("closed")
  })

  it("perdido: todos recusados", () => {
    expect(getProjectStatus(["rejected", "rejected"])).toBe("lost")
  })

  it("versões substituídas não contam", () => {
    expect(getProjectStatus(["superseded"])).toBe("empty")
    expect(getProjectStatus(["superseded", "approved"])).toBe("closed")
    expect(getProjectStatus(["superseded", "sent"])).toBe("negotiating")
  })
})
