import { describe, expect, it } from "vitest"
import { z } from "zod"

import { quoteSchema, type QuoteInput } from "../quote"

const validQuote: QuoteInput = {
  customerId: 1,
  projectId: 1,
  newProjectName: "",
  title: "Quarto",
  status: "draft",
  discount: 0,
  validUntil: "",
  notes: "",
  paymentTerms: "",
  deliveryTerms: "",
  items: [
    { type: "MATERIAL", materialId: 1, productId: null, description: "MDF", measurementUnit: "M2", quantity: 2, unitPrice: 50 },
  ],
}

// Erros por campo, como a API devolve em `fieldErrors`
function fieldErrors(input: unknown) {
  const result = quoteSchema.safeParse(input)
  return result.success ? {} : z.flattenError(result.error).fieldErrors
}

describe("quoteSchema", () => {
  it("aceita um orçamento válido", () => {
    expect(quoteSchema.safeParse(validQuote).success).toBe(true)
  })

  it("exige pelo menos um item", () => {
    expect(fieldErrors({ ...validQuote, items: [] }).items).toContain("Adicione pelo menos um item")
  })

  it("não deixa o desconto passar do subtotal", () => {
    // Subtotal = 2 × 50 = 100
    expect(fieldErrors({ ...validQuote, discount: 100 }).discount).toBeUndefined()
    expect(fieldErrors({ ...validQuote, discount: 100.01 }).discount).toContain("O desconto não pode ser maior que o subtotal")
  })

  it("projeto novo (projectId null) exige o nome do projeto", () => {
    expect(fieldErrors({ ...validQuote, projectId: null }).newProjectName).toContain("Informe o nome do projeto")
    expect(quoteSchema.safeParse({ ...validQuote, projectId: null, newProjectName: "Casa da Ana" }).success).toBe(true)
  })

  it("item de material precisa do material; de produto, do produto", () => {
    const productWithoutId = { ...validQuote.items[0], type: "PRODUCT" as const, materialId: null, productId: null }
    expect(quoteSchema.safeParse({ ...validQuote, items: [productWithoutId] }).success).toBe(false)
  })

  it("validade vazia ou data AAAA-MM-DD", () => {
    expect(quoteSchema.safeParse({ ...validQuote, validUntil: "2026-12-31" }).success).toBe(true)
    expect(fieldErrors({ ...validQuote, validUntil: "31/12/2026" }).validUntil).toContain("Data inválida")
  })

  it("aceita o status substituído", () => {
    expect(quoteSchema.safeParse({ ...validQuote, status: "superseded" }).success).toBe(true)
  })
})
