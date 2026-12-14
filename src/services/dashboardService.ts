// Indicadores do painel do Início, calculados a partir dos orçamentos. Usado pela API; nunca importar em componente client
import { differenceInCalendarDays, format, parseISO, startOfDay, startOfMonth, subDays, subMonths } from "date-fns"

import { getProjectStatus } from "@/db/constants"
import { roundMoney } from "@/utils/pricing"

import { listQuotes, type QuoteListItem } from "./quoteService"

const MONTHS_IN_CHART = 6
const EXPIRING_WINDOW_DAYS = 7
const APPROVAL_RATE_WINDOW_DAYS = 90
const PROJECTS_IN_PROGRESS_LIMIT = 5

// "2026-11": chave do mês, usada para agrupar e comparar
const monthKey = (date: Date) => format(date, "yyyy-MM")

function summarize(quotes: QuoteListItem[]) {
  return { total: roundMoney(quotes.reduce((sum, quote) => sum + quote.total, 0)), count: quotes.length }
}

// Orçado: pela data de criação. Aprovado: pela data em que foi aprovado (histórico de status), se continua aprovado
export async function getDashboard(now = new Date()) {
  const quotes = await listQuotes()
  // Versões substituídas não entram no "orçado": a versão nova já é contada (senão o valor apareceria duas vezes)
  const createdIn = (key: string) =>
    quotes.filter((quote) => quote.status !== "superseded" && monthKey(quote.createdAt) === key)
  // flatMap em vez de filter: assim o TypeScript sabe que approvedAt não é null nos que ficaram
  const approved = quotes.flatMap((quote) =>
    quote.status === "approved" && quote.approvedAt ? [{ ...quote, approvedAt: quote.approvedAt }] : []
  )
  const approvedIn = (key: string) => approved.filter((quote) => monthKey(quote.approvedAt) === key)

  const currentMonth = monthKey(now)
  const previousMonth = monthKey(subMonths(now, 1))
  const current = createdIn(currentMonth)
  // Mesmo período do mês anterior (ex.: dia 1 a 10 de outubro, se hoje é 10 de novembro):
  // comparar o mês em andamento com o mês anterior inteiro faria todo começo de mês parecer queda
  const sameMomentLastMonth = subMonths(now, 1)
  const previous = createdIn(previousMonth).filter((quote) => quote.createdAt <= sameMomentLastMonth)
  const approvedPrevious = approvedIn(previousMonth).filter((quote) => quote.approvedAt <= sameMomentLastMonth)

  // Últimos 6 meses, do mais antigo para o atual (meses sem orçamento entram com zero)
  const monthly = Array.from({ length: MONTHS_IN_CHART }, (_, index) => {
    const key = monthKey(subMonths(startOfMonth(now), MONTHS_IN_CHART - 1 - index))
    const list = createdIn(key)
    return { month: key, quoted: summarize(list).total, approved: summarize(approvedIn(key)).total, count: list.length }
  })

  // Taxa de aprovação: entre os decididos (aprovados + recusados) nos últimos 90 dias, pela data da decisão
  const since = subDays(now, APPROVAL_RATE_WINDOW_DAYS)
  const decided = quotes.filter(
    (quote) =>
      (quote.status === "approved" && quote.approvedAt && quote.approvedAt >= since) ||
      (quote.status === "rejected" && quote.rejectedAt && quote.rejectedAt >= since)
  )
  const approvedDecided = decided.filter((quote) => quote.status === "approved").length

  // Enviados esperando resposta, e os que vencem nos próximos 7 dias (ou já venceram)
  const awaiting = quotes.filter((quote) => quote.status === "sent")
  const today = startOfDay(now)
  const expiring = awaiting
    .flatMap(({ validUntil, ...quote }) => (validUntil ? [{ ...quote, validUntil }] : []))
    .map((quote) => ({
      id: quote.id,
      title: quote.title,
      customerName: quote.customerName,
      validUntil: quote.validUntil,
      total: quote.total,
      // Negativo = já venceu
      daysLeft: differenceInCalendarDays(parseISO(quote.validUntil), today),
    }))
    .filter((quote) => quote.daysLeft <= EXPIRING_WINDOW_DAYS)
    .sort((a, b) => a.daysLeft - b.daysLeft)

  // Projetos com algum ambiente em aberto (rascunho ou enviado), do maior valor em aberto para o menor
  const projectsInProgress = [...Map.groupBy(quotes, (quote) => quote.projectId).values()]
    .map((projectQuotes) => {
      const active = projectQuotes.filter((quote) => quote.status !== "superseded")
      const open = active.filter((quote) => quote.status === "draft" || quote.status === "sent")
      const [first] = projectQuotes
      return {
        id: first.projectId,
        name: first.projectName,
        customerName: first.customerName,
        status: getProjectStatus(projectQuotes.map((quote) => quote.status)),
        openTotal: summarize(open).total,
        openCount: open.length,
        approvedCount: active.filter((quote) => quote.status === "approved").length,
        activeCount: active.length,
      }
    })
    .filter((project) => project.openCount > 0)
    .sort((a, b) => b.openTotal - a.openTotal)

  return {
    currentMonth,
    previousMonth,
    quoted: { ...summarize(current), previousTotal: summarize(previous).total },
    approved: { ...summarize(approvedIn(currentMonth)), previousTotal: summarize(approvedPrevious).total },
    awaiting: summarize(awaiting),
    approvalRate: {
      approved: approvedDecided,
      decided: decided.length,
      rate: decided.length ? approvedDecided / decided.length : null,
      windowDays: APPROVAL_RATE_WINDOW_DAYS,
    },
    monthly,
    expiring,
    expiringWindowDays: EXPIRING_WINDOW_DAYS,
    projectsInProgress: projectsInProgress.slice(0, PROJECTS_IN_PROGRESS_LIMIT),
    projectsInProgressCount: projectsInProgress.length,
  }
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>
