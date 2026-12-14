import { describe, expect, it } from "vitest"

import { hasPermission } from "../permissions"

describe("hasPermission", () => {
  it("administrador pode tudo", () => {
    expect(hasPermission("admin", { materials: ["write"], quotes: ["write"], company: ["write"] })).toBe(true)
  })

  it("compras cuida de materiais e produtos, mas não de orçamentos", () => {
    expect(hasPermission("purchasing", { materials: ["write"] })).toBe(true)
    expect(hasPermission("purchasing", { products: ["write"] })).toBe(true)
    expect(hasPermission("purchasing", { quotes: ["write"] })).toBe(false)
  })

  it("vendas cuida de clientes, projetos e orçamentos, mas não de materiais nem da empresa", () => {
    expect(hasPermission("sales", { customers: ["write"], projects: ["write"], quotes: ["write"] })).toBe(true)
    expect(hasPermission("sales", { materials: ["write"] })).toBe(false)
    expect(hasPermission("sales", { company: ["write"] })).toBe(false)
  })

  it("papel desconhecido ou ausente nunca tem permissão", () => {
    expect(hasPermission("visitante", { quotes: ["write"] })).toBe(false)
    expect(hasPermission(null, { quotes: ["write"] })).toBe(false)
    expect(hasPermission(undefined, { quotes: ["write"] })).toBe(false)
  })
})
