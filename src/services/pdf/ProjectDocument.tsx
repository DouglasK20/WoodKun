// PDF do projeto (proposta com os ambientes escolhidos)
import { Document, Page, Text, View } from "@react-pdf/renderer"

import type { CompanySettings, Customer } from "@/db/schema"
import { formatCurrency } from "@/utils/format"
import { roundMoney } from "@/utils/pricing"

import type { ProjectDetail } from "../projectService"
import type { QuoteDetail } from "../quoteService"
import { Footer } from "./Footer"
import { Header } from "./Header"
import type { Terms } from "./helpers"
import { ItemsTable } from "./ItemsTable"
import type { Logo } from "./logo"
import { NotesBlock } from "./NotesBlock"
import { Parties } from "./Parties"
import { styles } from "./styles"
import { TermsBlock } from "./TermsBlock"
import { Totals } from "./Totals"

type ProjectDocumentProps = {
  project: ProjectDetail
  // Orçamentos que entram na proposta, na ordem do projeto
  quotes: QuoteDetail[]
  customer: Customer
  company: CompanySettings | null
  logo: Logo
}

// Mesmas condições em todos os ambientes? Então aparecem uma vez só, no fim; senão, cada ambiente mostra as suas
function sharedTerms(quotes: QuoteDetail[]): Terms | null {
  const [first] = quotes
  const same = quotes.every((quote) => quote.paymentTerms === first.paymentTerms && quote.deliveryTerms === first.deliveryTerms)
  return same ? { paymentTerms: first.paymentTerms, deliveryTerms: first.deliveryTerms } : null
}

export function ProjectDocument({ project, quotes, customer, company, logo }: ProjectDocumentProps) {
  const total = roundMoney(quotes.reduce((sum, quote) => sum + quote.total, 0))
  // A proposta vale até a validade mais próxima entre os ambientes
  const validUntil = quotes.flatMap((quote) => (quote.validUntil ? [quote.validUntil] : [])).sort()[0] ?? null
  const terms = sharedTerms(quotes)

  return (
    <Document title={`Proposta - ${project.name}`} author="WoodKun">
      <Page size="A4" style={styles.page}>
        <Header
          company={company}
          logo={logo}
          documentLabel={`Proposta #${project.id}`}
          issuedAt={new Date().toISOString()}
          validUntil={validUntil}
        />
        <Parties customer={customer} site={project} />

        <Text style={styles.title}>{project.name}</Text>
        <Text style={[styles.muted, styles.subtitle]}>
          {quotes.length} {quotes.length === 1 ? "ambiente" : "ambientes"}
        </Text>

        {/* Resumo: um ambiente por linha e o total geral */}
        <View style={styles.tableHeader} wrap={false}>
          <Text style={styles.colRoom}>Ambiente</Text>
          <Text style={styles.colItemCount}>Itens</Text>
          <Text style={styles.colRoomTotal}>Valor</Text>
        </View>
        {quotes.map((quote, index) => (
          <View key={quote.id} style={styles.tableRow} wrap={false}>
            <Text style={styles.colRoom}>
              {index + 1}. {quote.title}
            </Text>
            <Text style={styles.colItemCount}>{quote.items.length}</Text>
            <Text style={styles.colRoomTotal}>{formatCurrency(quote.total)}</Text>
          </View>
        ))}
        <View style={styles.projectTotal} wrap={false}>
          <Text style={styles.bold}>Total da proposta</Text>
          <Text style={styles.grandTotalValue}>{formatCurrency(total)}</Text>
        </View>

        {/* Detalhe de cada ambiente: itens, totais e, se forem diferentes entre os ambientes, as condições */}
        {quotes.map((quote, index) => (
          <View key={quote.id}>
            {/* minPresenceAhead: o título não fica sozinho no pé da página, separado da tabela */}
            <Text style={styles.roomTitle} minPresenceAhead={80}>
              {index + 1}. {quote.title}
            </Text>
            <ItemsTable items={quote.items} />
            <Totals quote={quote} totalLabel="Total do ambiente" />
            {/* Com o nome do ambiente: se o bloco cair na página seguinte, ainda dá para saber de qual ambiente é */}
            {!terms && <TermsBlock terms={quote} title={`Condições · ${quote.title}`} style={styles.roomNotes} />}
            <NotesBlock notes={quote.notes} title={`Observações · ${quote.title}`} style={styles.roomNotes} />
          </View>
        ))}

        {terms && <TermsBlock terms={terms} />}
        {/* As observações do projeto não saem: são anotações internas (contato na obra, combinados) */}
        <Footer label="Proposta gerada pelo WoodKun" />
      </Page>
    </Document>
  )
}
