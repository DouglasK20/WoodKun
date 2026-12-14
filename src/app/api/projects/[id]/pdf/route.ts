import { NextResponse } from "next/server"

import { getCompany } from "@/services/companyService"
import { getCustomer } from "@/services/customerService"
import { getProject } from "@/services/projectService"
import { exportFileName } from "@/services/quoteCsv"
import { renderProjectPdf } from "@/services/quotePdf"
import { getQuote } from "@/services/quoteService"
import { notFound, parseId, withAuth } from "@/utils/api"
import { ensure } from "@/utils/ensure"

type RouteContext = {
  params: Promise<{ id: string }>
}

// GET /api/projects/:id/pdf?quotes=1,2,3
// Proposta com os orçamentos escolhidos (só os do projeto). Sem ?quotes=, entram todos menos os recusados e substituídos
export const GET = withAuth(async (request: Request, { params }: RouteContext) => {
  const id = parseId((await params).id)
  const project = id && (await getProject(id))
  if (!project) return notFound("Projeto não encontrado")

  const param = new URL(request.url).searchParams.get("quotes")
  const requestedIds = param?.split(",").map(Number)
  // Filtra pelos orçamentos do projeto: ids de outros projetos são ignorados (e a ordem é a do projeto)
  const selected = requestedIds
    ? project.quotes.filter((quote) => requestedIds.includes(quote.id))
    : project.quotes.filter((quote) => quote.status !== "rejected" && quote.status !== "superseded")
  if (selected.length === 0) {
    return NextResponse.json({ error: "Escolha pelo menos um orçamento do projeto para a proposta." }, { status: 400 })
  }

  // Os itens de cada orçamento (a lista do projeto só tem os totais)
  const quotes = (await Promise.all(selected.map((quote) => getQuote(quote.id)))).filter((quote) => quote !== undefined)
  // O PDF mostra os dados completos do cliente (documento, contato, endereço)
  const customer = ensure(await getCustomer(project.customerId), "Cliente do projeto não encontrado")
  const company = await getCompany()
  const pdf = await renderProjectPdf(project, quotes, customer, company)

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      // inline: abre no visualizador do navegador (de lá dá para imprimir ou baixar)
      "Content-Disposition": `inline; filename="${exportFileName("proposta", project.id, project.name)}.pdf"`,
    },
  })
})
