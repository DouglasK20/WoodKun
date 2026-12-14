// PDF do orçamento
import { Document, Page, Text } from "@react-pdf/renderer"

import type { CompanySettings, Customer } from "@/db/schema"

import type { QuoteDetail } from "../quoteService"
import { Footer } from "./Footer"
import { Header } from "./Header"
import { ItemsTable } from "./ItemsTable"
import type { Logo } from "./logo"
import { NotesBlock } from "./NotesBlock"
import { Parties } from "./Parties"
import { styles } from "./styles"
import { TermsBlock } from "./TermsBlock"
import { Totals } from "./Totals"

type QuoteDocumentProps = {
  quote: QuoteDetail
  customer: Customer
  company: CompanySettings | null
  logo: Logo
}

export function QuoteDocument({ quote, customer, company, logo }: QuoteDocumentProps) {
  return (
    <Document title={`Orçamento #${quote.id} - ${quote.title}`} author="WoodKun">
      <Page size="A4" style={styles.page}>
        <Header
          company={company}
          logo={logo}
          documentLabel={`Orçamento #${quote.id}`}
          issuedAt={quote.createdAt.toISOString()}
          validUntil={quote.validUntil}
        />
        <Parties customer={customer} site={quote.projectAddress} />

        <Text style={styles.title}>{quote.title}</Text>
        {/* Projeto ao qual o ambiente pertence. Os projetos criados a partir de orçamentos antigos têm o mesmo nome do título */}
        {quote.projectName !== quote.title && <Text style={[styles.muted, styles.subtitle]}>Projeto: {quote.projectName}</Text>}

        <ItemsTable items={quote.items} />
        <Totals quote={quote} />
        <TermsBlock terms={quote} />
        <NotesBlock notes={quote.notes} />
        <Footer label="Orçamento gerado pelo WoodKun" />
      </Page>
    </Document>
  )
}
