import { describe, expect, it } from "vitest"
import { z } from "zod"

import { customerSchema, type CustomerInput } from "../customer"

const emptyCustomer: CustomerInput = {
  name: "Ana",
  phone: "",
  email: "",
  document: "",
  zipCode: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  notes: "",
}

function fieldErrors(input: unknown) {
  const result = customerSchema.safeParse(input)
  return result.success ? {} : z.flattenError(result.error).fieldErrors
}

describe("customerSchema", () => {
  it("só o nome é obrigatório", () => {
    expect(customerSchema.safeParse(emptyCustomer).success).toBe(true)
    expect(fieldErrors({ ...emptyCustomer, name: "  " }).name).toContain("Informe o nome")
  })

  it("valida telefone, e-mail, CPF/CNPJ e CEP quando preenchidos", () => {
    const errors = fieldErrors({
      ...emptyCustomer,
      phone: "(41) 9999",
      email: "ana@",
      document: "529.982.247-24",
      zipCode: "8000",
    })
    expect(errors.phone).toContain("Telefone inválido")
    expect(errors.email).toContain("E-mail inválido")
    expect(errors.document).toContain("CPF ou CNPJ inválido")
    expect(errors.zipCode).toContain("CEP inválido")
  })

  it("aceita os campos preenchidos corretamente", () => {
    expect(
      customerSchema.safeParse({
        ...emptyCustomer,
        phone: "(41) 99999-8888",
        email: "ana@email.com",
        document: "529.982.247-25",
        zipCode: "80000-000",
        state: "PR",
      }).success
    ).toBe(true)
  })

  it("recusa UF que não existe", () => {
    expect(fieldErrors({ ...emptyCustomer, state: "XX" }).state).toContain("UF inválida")
  })
})
