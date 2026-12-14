import { describe, expect, it } from "vitest"

import { isValidDocument } from "../documents"

describe("isValidDocument", () => {
  it("aceita CPF válido, com ou sem máscara", () => {
    expect(isValidDocument("529.982.247-25")).toBe(true)
    expect(isValidDocument("52998224725")).toBe(true)
  })

  it("recusa CPF com dígito verificador errado", () => {
    expect(isValidDocument("529.982.247-24")).toBe(false)
  })

  it("aceita CNPJ válido e recusa dígito errado", () => {
    expect(isValidDocument("11.222.333/0001-81")).toBe(true)
    expect(isValidDocument("11.222.333/0001-80")).toBe(false)
  })

  it("recusa números repetidos e tamanhos inválidos", () => {
    expect(isValidDocument("111.111.111-11")).toBe(false)
    expect(isValidDocument("00.000.000/0000-00")).toBe(false)
    expect(isValidDocument("123")).toBe(false)
    expect(isValidDocument("")).toBe(false)
  })
})
