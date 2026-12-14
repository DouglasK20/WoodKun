import { describe, expect, it } from "vitest"

import { formatAddress, formatCurrency, formatDate, formatDateTime } from "../format"

// O Intl usa espaço não separável entre "R$" e o valor
const NBSP = " "

describe("formatCurrency", () => {
  it("formata em reais", () => {
    expect(formatCurrency(1234.5)).toBe(`R$${NBSP}1.234,50`)
    expect(formatCurrency(0)).toBe(`R$${NBSP}0,00`)
  })
})

// Os testes rodam no fuso de Brasília (vitest.config.ts)
describe("formatDate", () => {
  it("não muda o dia de uma data AAAA-MM-DD", () => {
    expect(formatDate("2026-03-01")).toBe("01/03/2026")
  })

  it("converte data/hora UTC para o fuso local", () => {
    // 02:00 UTC = 23:00 do dia anterior em Brasília
    expect(formatDate("2026-03-01T02:00:00.000Z")).toBe("28/02/2026")
  })
})

describe("formatDateTime", () => {
  it("mostra data e hora no fuso local", () => {
    expect(formatDateTime("2026-11-01T21:20:00.000Z")).toBe("01/11/2026 às 18:20")
  })
})

describe("formatAddress", () => {
  const empty = { street: null, number: null, complement: null, neighborhood: null, city: null, state: null, zipCode: null }

  it("junta só as partes preenchidas", () => {
    expect(
      formatAddress({
        street: "Rua X",
        number: "10",
        complement: "ap 2",
        neighborhood: "Centro",
        city: "Curitiba",
        state: "PR",
        zipCode: "80000-000",
      })
    ).toBe("Rua X, 10, ap 2 · Centro - Curitiba/PR · CEP 80000-000")
    expect(formatAddress({ ...empty, city: "Curitiba", state: "PR" })).toBe("Curitiba/PR")
  })

  it("devolve texto vazio sem endereço", () => {
    expect(formatAddress(empty)).toBe("")
  })
})
