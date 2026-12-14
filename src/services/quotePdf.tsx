// Gera os PDFs de orçamento e de projeto (proposta com vários ambientes) com @react-pdf/renderer
// (componentes React que viram PDF, só no servidor)
import { renderToBuffer } from "@react-pdf/renderer"

import type { CompanySettings, Customer } from "@/db/schema"

import { loadLogo } from "./pdf/logo"
import { ProjectDocument } from "./pdf/ProjectDocument"
import { QuoteDocument } from "./pdf/QuoteDocument"
import type { ProjectDetail } from "./projectService"
import type { QuoteDetail } from "./quoteService"

// As partes de cada PDF (cabeçalho, tabela de itens, totais, condições…) ficam em ./pdf, um componente por arquivo

export async function renderQuotePdf(quote: QuoteDetail, customer: Customer, company: CompanySettings | null) {
  const logo = await loadLogo(company?.logoUrl)
  return renderToBuffer(<QuoteDocument quote={quote} customer={customer} company={company} logo={logo} />)
}

export async function renderProjectPdf(
  project: ProjectDetail,
  quotes: QuoteDetail[],
  customer: Customer,
  company: CompanySettings | null
) {
  const logo = await loadLogo(company?.logoUrl)
  return renderToBuffer(<ProjectDocument project={project} quotes={quotes} customer={customer} company={company} logo={logo} />)
}
