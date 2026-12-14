// Acesso ao banco para projetos. Usado pela API; nunca importar em componente client
import { desc, eq, getTableColumns } from "drizzle-orm"

import { db } from "@/db"
import { getProjectStatus } from "@/db/constants"
import { customers, projects } from "@/db/schema"
import type { ProjectInput } from "@/schemas/project"
import { isForeignKeyError } from "@/utils/dbErrors"
import { ensure } from "@/utils/ensure"
import { roundMoney } from "@/utils/pricing"

import { listQuotes, type QuoteListItem } from "./quoteService"

// Campos opcionais vazios ("") viram null no banco
function toRow(input: ProjectInput) {
  return {
    customerId: input.customerId,
    name: input.name,
    zipCode: input.zipCode || null,
    street: input.street || null,
    number: input.number || null,
    complement: input.complement || null,
    neighborhood: input.neighborhood || null,
    city: input.city || null,
    state: input.state || null,
    notes: input.notes || null,
  }
}

// Números do projeto a partir dos seus orçamentos. O status também é calculado, nunca salvo.
// Versões substituídas aparecem na lista (quoteCount), mas não entram no status nem nos totais
function summarize(projectQuotes: QuoteListItem[]) {
  const active = projectQuotes.filter((quote) => quote.status !== "superseded")
  const approved = active.filter((quote) => quote.status === "approved")
  const open = active.filter((quote) => quote.status === "draft" || quote.status === "sent")
  const sum = (list: QuoteListItem[]) => roundMoney(list.reduce((total, quote) => total + quote.total, 0))

  return {
    status: getProjectStatus(projectQuotes.map((quote) => quote.status)),
    quoteCount: projectQuotes.length,
    activeCount: active.length,
    approvedCount: approved.length,
    quotedTotal: sum(active),
    approvedTotal: sum(approved),
    // Em negociação (rascunho + enviado): usado no Início
    openTotal: sum(open),
  }
}

const projectColumns = { ...getTableColumns(projects), customerName: customers.name }

export async function listProjects() {
  const [rows, allQuotes] = await Promise.all([
    db
      .select(projectColumns)
      .from(projects)
      .innerJoin(customers, eq(customers.id, projects.customerId))
      .orderBy(desc(projects.createdAt), desc(projects.id)),
    listQuotes(),
  ])

  // Agrupa os orçamentos por projeto em memória (uma consulta só, em vez de uma por projeto)
  const quotesByProject = Map.groupBy(allQuotes, (quote) => quote.projectId)
  return rows.map((project) => ({ ...project, ...summarize(quotesByProject.get(project.id) ?? []) }))
}

export async function getProject(id: number) {
  const [project] = await db
    .select(projectColumns)
    .from(projects)
    .innerJoin(customers, eq(customers.id, projects.customerId))
    .where(eq(projects.id, id))
    .limit(1)
  if (!project) return undefined

  // Na tela do projeto, os ambientes aparecem na ordem em que foram criados
  const projectQuotes = (await listQuotes({ projectId: id })).reverse()
  return { ...project, ...summarize(projectQuotes), quotes: projectQuotes }
}

async function customerExists(customerId: number) {
  const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.id, customerId))
  return !!customer
}

export async function createProject(input: ProjectInput) {
  if (!(await customerExists(input.customerId))) return { invalidField: "customerId" as const }

  const [{ id }] = await db.insert(projects).values(toRow(input)).$returningId()
  return { project: ensure(await getProject(id), `Projeto ${id} não encontrado após salvar`) }
}

export async function updateProject(id: number, input: ProjectInput) {
  const [existing] = await db.select({ id: projects.id }).from(projects).where(eq(projects.id, id))
  if (!existing) return { notFound: true as const }
  if (!(await customerExists(input.customerId))) return { invalidField: "customerId" as const }

  await db.update(projects).set(toRow(input)).where(eq(projects.id, id))
  return { project: ensure(await getProject(id), `Projeto ${id} não encontrado após salvar`) }
}

export async function deleteProject(id: number): Promise<"deleted" | "not_found" | "in_use"> {
  const [existing] = await db.select({ id: projects.id }).from(projects).where(eq(projects.id, id))
  if (!existing) return "not_found"

  try {
    await db.delete(projects).where(eq(projects.id, id))
    return "deleted"
  } catch (error) {
    // O projeto tem orçamentos: precisam ser excluídos (ou movidos) antes
    if (isForeignKeyError(error)) return "in_use"
    throw error
  }
}

export type ProjectListItem = Awaited<ReturnType<typeof listProjects>>[number]
export type ProjectDetail = NonNullable<Awaited<ReturnType<typeof getProject>>>
