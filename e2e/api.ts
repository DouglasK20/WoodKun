// Atalhos para os testes e2e criarem dados pela API (mais rápido e estável que pela tela).
// Use a tela só para o que o teste quer verificar
import { expect, type APIRequestContext } from "@playwright/test"

async function send<T>(request: APIRequestContext, method: "POST" | "PUT", url: string, data: unknown): Promise<T> {
  const response = await request.fetch(url, { method, data })
  expect(response.ok(), `${method} ${url}: ${await response.text()}`).toBe(true)
  return response.json()
}

export function createCustomer(request: APIRequestContext, values: { name: string } & Record<string, string>) {
  return send<{ id: number; name: string }>(request, "POST", "/api/customers", {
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
    ...values,
  })
}

export function createMaterial(request: APIRequestContext, values: { name: string; unitPrice: number }) {
  return send<{ id: number; name: string; measurementUnit: "UN" | "M" | "M2"; unitPrice: number }>(
    request,
    "POST",
    "/api/materials",
    { description: "", measurementUnit: "UN", imageUrl: "", ...values }
  )
}

export function updateMaterial(
  request: APIRequestContext,
  material: { id: number; name: string; measurementUnit: string; unitPrice: number },
  values: { unitPrice: number }
) {
  return send<{ id: number }>(request, "PUT", `/api/materials/${material.id}`, {
    name: material.name,
    description: "",
    measurementUnit: material.measurementUnit,
    imageUrl: "",
    ...values,
  })
}

type QuoteValues = {
  customerId: number
  // Sem projectId: cria o projeto `newProjectName` junto com o orçamento
  projectId?: number
  newProjectName?: string
  title: string
  status?: "draft" | "sent" | "approved" | "rejected" | "superseded"
  material: { id: number; name: string; measurementUnit: string; unitPrice: number }
  quantity?: number
}

export function createQuote(request: APIRequestContext, values: QuoteValues) {
  const { material, quantity = 1, ...rest } = values
  return send<{ id: number; projectId: number; title: string }>(request, "POST", "/api/quotes", {
    projectId: null,
    newProjectName: "",
    status: "draft",
    discount: 0,
    validUntil: "",
    notes: "",
    paymentTerms: "",
    deliveryTerms: "",
    ...rest,
    items: [
      {
        type: "MATERIAL",
        materialId: material.id,
        productId: null,
        description: material.name,
        measurementUnit: material.measurementUnit,
        quantity,
        unitPrice: material.unitPrice,
      },
    ],
  })
}
