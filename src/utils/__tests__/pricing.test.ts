import { describe, expect, it } from "vitest"

import { calculateItemsTotal, calculatePrice, calculateQuoteTotal, roundMoney } from "../pricing"

describe("roundMoney", () => {
  it("arredonda para centavos", () => {
    expect(roundMoney(10.004)).toBe(10)
    expect(roundMoney(10.005)).toBe(10.01)
  })

  it("não erra centavos por causa do ponto flutuante", () => {
    // 280.95 * 1.5 = 421.42499999999995 no JavaScript
    expect(roundMoney(280.95 * 1.5)).toBe(421.43)
    expect(roundMoney(0.1 + 0.2)).toBe(0.3)
  })
})

describe("calculateItemsTotal", () => {
  it("soma quantidade × preço de cada item", () => {
    expect(
      calculateItemsTotal([
        { quantity: 2, unitPrice: 10 },
        { quantity: 1.5, unitPrice: 280.95 },
      ])
    ).toBe(441.43)
  })

  it("lista vazia dá zero", () => {
    expect(calculateItemsTotal([])).toBe(0)
  })
})

describe("calculatePrice", () => {
  it("aplica a margem de lucro sobre o custo", () => {
    expect(calculatePrice(100, 30)).toBe(130)
    expect(calculatePrice(99.99, 0)).toBe(99.99)
    expect(calculatePrice(33.33, 15)).toBe(38.33)
  })
})

describe("calculateQuoteTotal", () => {
  it("subtrai o desconto do subtotal", () => {
    expect(calculateQuoteTotal(1000, 150.5)).toBe(849.5)
  })

  it("nunca fica negativo", () => {
    expect(calculateQuoteTotal(100, 150)).toBe(0)
  })
})
