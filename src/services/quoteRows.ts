// Partes da gravação de orçamentos usadas pelo quoteService: validação das referências e montagem das linhas
import { eq, inArray } from "drizzle-orm"

import { db } from "@/db"
import { customers, materials, products, projects } from "@/db/schema"
import type { QuoteInput } from "@/schemas/quote"

// Quem está fazendo a alteração (vai para o histórico de status)
export type Actor = { id: string; name: string }

// Confere se projeto (do cliente informado), cliente, materiais e produtos existem. Devolve o campo com problema (ou null)
export async function findInvalidReference(input: QuoteInput): Promise<"customerId" | "projectId" | "items" | null> {
  if (input.projectId !== null) {
    const [project] = await db
      .select({ customerId: projects.customerId })
      .from(projects)
      .where(eq(projects.id, input.projectId))
    if (!project || project.customerId !== input.customerId) return "projectId"
  } else {
    const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.id, input.customerId))
    if (!customer) return "customerId"
  }

  const materialIds = [...new Set(input.items.flatMap((item) => (item.materialId ? [item.materialId] : [])))]
  const productIds = [...new Set(input.items.flatMap((item) => (item.productId ? [item.productId] : [])))]

  if (materialIds.length) {
    const found = await db.select({ id: materials.id }).from(materials).where(inArray(materials.id, materialIds))
    if (found.length !== materialIds.length) return "items"
  }
  if (productIds.length) {
    const found = await db.select({ id: products.id }).from(products).where(inArray(products.id, productIds))
    if (found.length !== productIds.length) return "items"
  }
  return null
}

export function toRow(input: QuoteInput, projectId: number) {
  return {
    projectId,
    title: input.title,
    status: input.status,
    discount: input.discount,
    validUntil: input.validUntil || null,
    notes: input.notes || null,
    paymentTerms: input.paymentTerms || null,
    deliveryTerms: input.deliveryTerms || null,
  }
}

export function toItemRows(quoteId: number, input: QuoteInput) {
  return input.items.map((item) => ({
    quoteId,
    type: item.type,
    // Garante que só o id do tipo certo é salvo
    materialId: item.type === "MATERIAL" ? item.materialId : null,
    productId: item.type === "PRODUCT" ? item.productId : null,
    description: item.description,
    measurementUnit: item.measurementUnit,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  }))
}

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Projeto escolhido ou, sem projectId, um projeto novo do cliente criado na mesma transação do orçamento
export async function resolveProjectId(tx: Transaction, input: QuoteInput) {
  if (input.projectId !== null) return input.projectId
  const [{ id }] = await tx.insert(projects).values({ customerId: input.customerId, name: input.newProjectName }).$returningId()
  return id
}

export function historyRow(quoteId: number, status: QuoteInput["status"], actor: Actor) {
  return { quoteId, status, changedBy: actor.id, changedByName: actor.name }
}
