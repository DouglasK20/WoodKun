import { describe, expect, it } from "vitest"

import { maskDocument, maskPhone, maskZipCode, onlyDigits } from "../masks"

describe("onlyDigits", () => {
  it("remove tudo que não é número", () => {
    expect(onlyDigits("(41) 99999-8888")).toBe("41999998888")
  })
})

describe("maskPhone", () => {
  it("formata celular (11 dígitos) e fixo (10 dígitos)", () => {
    expect(maskPhone("41999998888")).toBe("(41) 99999-8888")
    expect(maskPhone("4133334444")).toBe("(41) 3333-4444")
  })

  it("vai formando enquanto a pessoa digita", () => {
    expect(maskPhone("4")).toBe("(4")
    expect(maskPhone("419")).toBe("(41) 9")
  })

  it("ignora dígitos a mais", () => {
    expect(maskPhone("419999988881234")).toBe("(41) 99999-8888")
  })
})

describe("maskDocument", () => {
  it("formata CPF até 11 dígitos e CNPJ acima disso", () => {
    expect(maskDocument("52998224725")).toBe("529.982.247-25")
    expect(maskDocument("11222333000181")).toBe("11.222.333/0001-81")
  })

  it("reformata quando a pessoa cola um valor já com máscara", () => {
    expect(maskDocument("529.982.247-25")).toBe("529.982.247-25")
  })
})

describe("maskZipCode", () => {
  it("formata o CEP e ignora dígitos a mais", () => {
    expect(maskZipCode("80000000")).toBe("80000-000")
    expect(maskZipCode("800000001234")).toBe("80000-000")
  })
})
