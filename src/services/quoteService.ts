// Acesso ao banco para orçamentos. Usado pela API; nunca importar em componente client
import { asc, count, desc, eq, getTableColumns, inArray, sql, type SQL } from "drizzle-orm"
import { db } from "@/db"
import { customers, materials, products, projects, quoteItems, quotes, quoteStatusHistory } from "@/db/schema"
import type { QuoteInput } from "@/schemas/quote"
import { addDays, format } from "date-fns"
import { calculateItemsTotal, calculateQuoteTotal, roundMoney } from "@/utils/pricing"
import { getCompany } from "./companyService"

// Quem está fazendo a alteração (vai para o histórico de status)
export type Actor = { id: string; name: string }

// Data da última vez que o orçamento entrou no status (subconsulta no histórico). null se nunca entrou
const lastTimeIn = (status: "approved" | "rejected" | "sent") =>
  sql<Date | null>`(select max(${quoteStatusHistory.changedAt}) from ${quoteStatusHistory} where ${quoteStatusHistory.quoteId} = ${quotes.id} and ${quoteStatusHistory.status} = ${status})`.mapWith(
    (value) => (value ? new Date(value) : null)
  )

// Lista com projeto, cliente (do projeto) e subtotal calculado no banco (SUM dos itens), mais recentes primeiro
// Com projectId, só os orçamentos daquele projeto (tela do projeto)
export async function listQuotes(filter: { projectId?: number } = {}) {
  const where: SQL | undefined = filter.projectId ? eq(quotes.projectId, filter.projectId) : undefined

  const rows = await db
    .select({
      ...getTableColumns(quotes),
      projectName: projects.name,
      customerId: projects.customerId,
      customerName: customers.name,
      subtotal: sql<number>`coalesce(sum(${quoteItems.quantity} * ${quoteItems.unitPrice}), 0)`.mapWith(Number),
      itemCount: count(quoteItems.id),
      // Datas reais vindas do histórico (o painel usa para "aprovado no mês" e taxa de aprovação)
      approvedAt: lastTimeIn("approved"),
      rejectedAt: lastTimeIn("rejected"),
    })
    .from(quotes)
    .innerJoin(projects, eq(projects.id, quotes.projectId))
    .innerJoin(customers, eq(customers.id, projects.customerId))
    .leftJoin(quoteItems, eq(quoteItems.quoteId, quotes.id))
    .where(where)
    .groupBy(quotes.id, projects.id, customers.id)
    .orderBy(desc(quotes.createdAt), desc(quotes.id))

  return rows.map((row) => ({
    ...row,
    subtotal: roundMoney(row.subtotal),
    total: calculateQuoteTotal(row.subtotal, row.discount),
  }))
}

export async function getQuote(id: number) {
  const [quote] = await db
    .select({
      ...getTableColumns(quotes),
      projectName: projects.name,
      // Endereço da obra (do projeto): sai no PDF como "Local da obra"
      projectAddress: {
        zipCode: projects.zipCode,
        street: projects.street,
        number: projects.number,
        complement: projects.complement,
        neighborhood: projects.neighborhood,
        city: projects.city,
        state: projects.state,
      },
      customerId: projects.customerId,
      customerName: customers.name,
    })
    .from(quotes)
    .innerJoin(projects, eq(projects.id, quotes.projectId))
    .innerJoin(customers, eq(customers.id, projects.customerId))
    .where(eq(quotes.id, id))
    .limit(1)
  if (!quote) return undefined

  const items = await db
    .select({
      type: quoteItems.type,
      materialId: quoteItems.materialId,
      productId: quoteItems.productId,
      description: quoteItems.description,
      measurementUnit: quoteItems.measurementUnit,
      quantity: quoteItems.quantity,
      unitPrice: quoteItems.unitPrice,
    })
    .from(quoteItems)
    .where(eq(quoteItems.quoteId, id))
    .orderBy(asc(quoteItems.id))

  const subtotal = calculateItemsTotal(items)

  // Linha do tempo dos status, do mais antigo para o mais recente
  const history = await db
    .select({
      status: quoteStatusHistory.status,
      changedAt: quoteStatusHistory.changedAt,
      changedByName: quoteStatusHistory.changedByName,
    })
    .from(quoteStatusHistory)
    .where(eq(quoteStatusHistory.quoteId, id))
    .orderBy(asc(quoteStatusHistory.changedAt), asc(quoteStatusHistory.id))

  return { ...quote, items, history, subtotal, total: calculateQuoteTotal(subtotal, quote.discount) }
}

// Confere se projeto (do cliente informado), cliente, materiais e produtos existem. Devolve o campo com problema (ou null)
async function findInvalidReference(input: QuoteInput): Promise<"customerId" | "projectId" | "items" | null> {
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

function toRow(input: QuoteInput, projectId: number) {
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

function toItemRows(quoteId: number, input: QuoteInput) {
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

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Projeto escolhido ou, sem projectId, um projeto novo do cliente criado na mesma transação do orçamento
async function resolveProjectId(tx: Transaction, input: QuoteInput) {
  if (input.projectId !== null) return input.projectId
  const [{ id }] = await tx.insert(projects).values({ customerId: input.customerId, name: input.newProjectName }).$returningId()
  return id
}

function historyRow(quoteId: number, status: QuoteInput["status"], actor: Actor) {
  return { quoteId, status, changedBy: actor.id, changedByName: actor.name }
}

export async function createQuote(input: QuoteInput, actor: Actor) {
  const invalidField = await findInvalidReference(input)
  if (invalidField) return { invalidField }

  // Transação: projeto novo (se for o caso), orçamento e itens são salvos juntos, ou nada é salvo
  const id = await db.transaction(async (tx) => {
    const projectId = await resolveProjectId(tx, input)
    const [{ id }] = await tx.insert(quotes).values(toRow(input, projectId)).$returningId()
    await tx.insert(quoteItems).values(toItemRows(id, input))
    // Primeiro registro do histórico: o status com que o orçamento nasceu
    await tx.insert(quoteStatusHistory).values(historyRow(id, input.status, actor))
    return id
  })

  return { quote: (await getQuote(id))! }
}

export async function updateQuote(id: number, input: QuoteInput, actor: Actor) {
  const [existing] = await db.select({ id: quotes.id, status: quotes.status }).from(quotes).where(eq(quotes.id, id))
  if (!existing) return { notFound: true as const }

  const invalidField = await findInvalidReference(input)
  if (invalidField) return { invalidField }

  // Apaga os itens antigos e grava os novos, tudo na mesma transação
  await db.transaction(async (tx) => {
    const projectId = await resolveProjectId(tx, input)
    await tx.update(quotes).set(toRow(input, projectId)).where(eq(quotes.id, id))
    await tx.delete(quoteItems).where(eq(quoteItems.quoteId, id))
    await tx.insert(quoteItems).values(toItemRows(id, input))
    // Só registra no histórico quando o status realmente muda (editar itens ou título não conta)
    if (existing.status !== input.status) await tx.insert(quoteStatusHistory).values(historyRow(id, input.status, actor))
  })

  return { quote: (await getQuote(id))! }
}

// "Quarto" → "Quarto (cópia)"; se já existir no projeto, "Quarto (cópia 2)", "(cópia 3)"…
// Duplicar uma cópia não empilha sufixos: "Quarto (cópia)" também vira "Quarto (cópia 2)"
const COPY_SUFFIX = / \(cópia(?: \d+)?\)$/

function copyTitle(title: string, takenTitles: Set<string>) {
  const base = title.replace(COPY_SUFFIX, "")
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? " (cópia)" : ` (cópia ${n})`
    // O título tem no máximo 255 caracteres: corta a base para o sufixo caber
    const candidate = base.slice(0, 255 - suffix.length) + suffix
    if (!takenTitles.has(candidate)) return candidate
  }
}

// Cria um orçamento novo no mesmo projeto, com os mesmos itens (e preços), desconto, condições e observações.
// A cópia começa como rascunho, com histórico próprio, e com a validade padrão da empresa contada a partir de hoje
// (sem validade padrão, mantém a do original)
export async function duplicateQuote(id: number, actor: Actor) {
  const original = await getQuote(id)
  if (!original) return { notFound: true as const }

  const [siblings, company] = await Promise.all([
    db.select({ title: quotes.title }).from(quotes).where(eq(quotes.projectId, original.projectId)),
    getCompany(),
  ])
  const validUntil = company?.defaultValidityDays
    ? format(addDays(new Date(), company.defaultValidityDays), "yyyy-MM-dd")
    : original.validUntil

  const input: QuoteInput = {
    customerId: original.customerId,
    projectId: original.projectId,
    newProjectName: "",
    title: copyTitle(original.title, new Set(siblings.map((sibling) => sibling.title))),
    status: "draft",
    discount: original.discount,
    validUntil: validUntil ?? "",
    notes: original.notes ?? "",
    paymentTerms: original.paymentTerms ?? "",
    deliveryTerms: original.deliveryTerms ?? "",
    items: original.items,
  }

  const newId = await db.transaction(async (tx) => {
    const [{ id: newId }] = await tx.insert(quotes).values(toRow(input, original.projectId)).$returningId()
    await tx.insert(quoteItems).values(toItemRows(newId, input))
    await tx.insert(quoteStatusHistory).values(historyRow(newId, "draft", actor))
    return newId
  })

  return { quote: (await getQuote(newId))! }
}

export async function deleteQuote(id: number): Promise<"deleted" | "not_found"> {
  const [existing] = await db.select({ id: quotes.id }).from(quotes).where(eq(quotes.id, id))
  if (!existing) return "not_found"

  // Os itens (quote_items) são apagados junto pelo ON DELETE CASCADE
  await db.delete(quotes).where(eq(quotes.id, id))
  return "deleted"
}

export type QuoteListItem = Awaited<ReturnType<typeof listQuotes>>[number]
export type QuoteDetail = NonNullable<Awaited<ReturnType<typeof getQuote>>>
