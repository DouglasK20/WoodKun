import { describe, expect, it } from "vitest"

import { planPriceUpdate, type CurrentPrices } from "../priceUpdates"

const prices: CurrentPrices = {
  materials: new Map([
    [1, 120],
    [2, 50],
  ]),
  products: new Map([[10, 730.98]]),
}

const material = (materialId: number, unitPrice: number, quantity = 1) => ({
  type: "MATERIAL" as const,
  materialId,
  productId: null,
  description: `Material ${materialId}`,
  quantity,
  unitPrice,
})

const product = (productId: number, unitPrice: number, quantity = 1) => ({
  type: "PRODUCT" as const,
  materialId: null,
  productId,
  description: `Produto ${productId}`,
  quantity,
  unitPrice,
})

describe("planPriceUpdate", () => {
  it("lista só os itens cujo preço mudou, com o preço guardado e o atual", () => {
    const plan = planPriceUpdate([material(1, 100), material(2, 50), product(10, 700)], prices)
    expect(plan.changes).toEqual([
      { index: 0, description: "Material 1", currentPrice: 100, newPrice: 120 },
      { index: 2, description: "Produto 10", currentPrice: 700, newPrice: 730.98 },
    ])
    expect(plan.missing).toEqual([])
  })

  it("calcula o subtotal antes e depois de aplicar", () => {
    const plan = planPriceUpdate([material(1, 100, 2), material(2, 50, 3)], prices)
    // antes: 2×100 + 3×50 = 350; depois: 2×120 + 3×50 = 390
    expect(plan.subtotalBefore).toBe(350)
    expect(plan.subtotalAfter).toBe(390)
  })

  it("mantém o preço de itens cujo material ou produto não existe mais", () => {
    const plan = planPriceUpdate([material(99, 10), product(77, 20)], prices)
    expect(plan.changes).toEqual([])
    expect(plan.missing).toEqual([
      { index: 0, description: "Material 99" },
      { index: 1, description: "Produto 77" },
    ])
    expect(plan.subtotalAfter).toBe(plan.subtotalBefore)
  })

  it("sem mudanças quando os preços já são os atuais (ignora ruído de ponto flutuante)", () => {
    const plan = planPriceUpdate([material(1, 120), material(2, 50.000000001)], prices)
    expect(plan.changes).toEqual([])
  })

  it("preço vazio no formulário (NaN) conta como zero e é atualizado", () => {
    const plan = planPriceUpdate([material(2, Number.NaN, 2)], prices)
    expect(plan.changes).toEqual([{ index: 0, description: "Material 2", currentPrice: 0, newPrice: 50 }])
    expect(plan.subtotalBefore).toBe(0)
    expect(plan.subtotalAfter).toBe(100)
  })
})
