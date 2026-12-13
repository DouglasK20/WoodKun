// Gera os PDFs de orçamento e de projeto (proposta com vários ambientes) com @react-pdf/renderer
// (componentes React que viram PDF, só no servidor)
import path from "node:path"
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer"
import sharp from "sharp"
import { MEASUREMENT_UNIT_SHORT } from "@/db/constants"
import type { CompanySettings, Customer } from "@/db/schema"
import { formatAddress, formatCurrency, formatDate } from "@/utils/format"
import { roundMoney } from "@/utils/pricing"
import type { ProjectDetail } from "./projectService"
import type { QuoteDetail } from "./quoteService"
import { readImageByUrl } from "./uploadService"

// O PDF não enxerga as variáveis CSS do app, então as cores da marca vão em hexadecimal
const colors = {
  primary: "#8a5a2b",
  text: "#2b2622",
  muted: "#7a7067",
  border: "#e6dfd6",
  headerBackground: "#f6f1ea",
}

// Desliga a hifenização automática (usa regras do inglês e pode quebrar palavras em português no lugar errado)
Font.registerHyphenationCallback((word) => [word])

// Logo padrão (WoodKun), usado enquanto a empresa não envia o dela
const DEFAULT_LOGO_PATH = path.join(process.cwd(), "public/assets/Logotipo-WoodKun-pdf.png")
const DEFAULT_LOGO_RATIO = 240 / 187

// Área máxima do logo no cabeçalho (em pontos)
const LOGO_MAX_WIDTH = 90
const LOGO_MAX_HEIGHT = 56

const quantityFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

// Estilos parecidos com CSS, mas o layout é sempre flexbox (como no React Native)
const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 60, fontFamily: "Helvetica", fontSize: 10, color: colors.text },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingRight: 16 },
  brandText: { flex: 1 },
  documentInfo: { flexShrink: 0 },
  brandName: { fontSize: 16, fontFamily: "Helvetica-Bold", color: colors.primary },
  brandDetail: { fontSize: 8, color: colors.muted, marginTop: 1 },
  documentNumber: { fontSize: 14, fontFamily: "Helvetica-Bold", textAlign: "right" },
  muted: { color: colors.muted },
  right: { textAlign: "right" },
  bold: { fontFamily: "Helvetica-Bold" },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 16 },
  sectionTitle: { fontSize: 8, color: colors.muted, textTransform: "uppercase", marginBottom: 4 },
  parties: { flexDirection: "row", gap: 24 },
  party: { flex: 1 },
  customerName: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 10 },
  subtitle: { marginTop: -8, marginBottom: 10 },
  roomTitle: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 24, marginBottom: 8 },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: colors.headerBackground,
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  colDescription: { flex: 4, paddingRight: 8 },
  colQuantity: { flex: 1.2, textAlign: "right" },
  colUnit: { flex: 0.8, paddingLeft: 6 },
  colPrice: { flex: 1.6, textAlign: "right" },
  colSubtotal: { flex: 1.6, textAlign: "right" },
  colRoom: { flex: 5, paddingRight: 8 },
  colItemCount: { flex: 1.2, textAlign: "right" },
  colRoomTotal: { flex: 2, textAlign: "right" },
  itemType: { fontSize: 8, color: colors.muted, marginTop: 1 },
  totals: { marginTop: 12, marginLeft: "auto", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 4,
    paddingTop: 6,
  },
  grandTotalValue: { fontSize: 14, fontFamily: "Helvetica-Bold", color: colors.primary },
  projectTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: colors.headerBackground,
  },
  notes: { marginTop: 24 },
  roomNotes: { marginTop: 12 },
  term: { marginBottom: 2 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: colors.muted,
  },
})

// Cliente e empresa têm os mesmos campos de endereço e contato
type AddressAndContact = Pick<
  Customer,
  "document" | "phone" | "email" | "zipCode" | "street" | "number" | "complement" | "neighborhood" | "city" | "state"
>
type Address = Parameters<typeof formatAddress>[0]

function formatContact(entity: AddressAndContact) {
  return [entity.document, entity.phone, entity.email].filter(Boolean).join(" · ")
}

type Logo = {
  src: string | { data: Buffer; format: "png" }
  // largura ÷ altura da imagem, para calcular o tamanho sem esticar
  ratio: number
}

// Encaixa o logo na área máxima mantendo a proporção (largo: limita a largura; quadrado/alto: limita a altura)
function logoSize(ratio: number) {
  return ratio >= LOGO_MAX_WIDTH / LOGO_MAX_HEIGHT
    ? { width: LOGO_MAX_WIDTH, height: LOGO_MAX_WIDTH / ratio }
    : { width: LOGO_MAX_HEIGHT * ratio, height: LOGO_MAX_HEIGHT }
}

type Terms = { paymentTerms: string | null; deliveryTerms: string | null }

// ---------- Partes comuns aos dois documentos ----------

type HeaderProps = {
  company: CompanySettings | null
  logo: Logo
  // "Orçamento #12" / "Proposta #3"
  documentLabel: string
  issuedAt: string
  validUntil: string | null
}

// Logo e dados da marcenaria à esquerda; número, data de emissão e validade à direita
function Header({ company, logo, documentLabel, issuedAt, validUntil }: HeaderProps) {
  return (
    <>
      <View style={styles.header}>
        <View style={styles.brand}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não é <img> e não aceita alt */}
          <Image src={logo.src} style={logoSize(logo.ratio)} />
          {company ? (
            <View style={styles.brandText}>
              <Text style={styles.brandName}>{company.name}</Text>
              {formatContact(company) && <Text style={styles.brandDetail}>{formatContact(company)}</Text>}
              {formatAddress(company) && <Text style={styles.brandDetail}>{formatAddress(company)}</Text>}
            </View>
          ) : (
            <Text style={styles.brandName}>WoodKun</Text>
          )}
        </View>
        <View style={styles.documentInfo}>
          <Text style={styles.documentNumber}>{documentLabel}</Text>
          <Text style={[styles.muted, styles.right]}>Emitido em {formatDate(issuedAt)}</Text>
          {validUntil && <Text style={[styles.muted, styles.right]}>Válido até {formatDate(validUntil)}</Text>}
        </View>
      </View>
      <View style={styles.divider} />
    </>
  )
}

// Cliente e, ao lado, o local da obra (só quando foi preenchido e é diferente do endereço do cliente)
function Parties({ customer, site }: { customer: Customer; site: Address }) {
  const contact = formatContact(customer)
  const address = formatAddress(customer)
  const siteAddress = formatAddress(site)

  return (
    <View style={styles.parties}>
      <View style={styles.party}>
        <Text style={styles.sectionTitle}>Cliente</Text>
        <Text style={styles.customerName}>{customer.name}</Text>
        {contact && <Text style={styles.muted}>{contact}</Text>}
        {address && <Text style={styles.muted}>{address}</Text>}
      </View>
      {siteAddress && siteAddress !== address && (
        <View style={styles.party}>
          <Text style={styles.sectionTitle}>Local da obra</Text>
          <Text style={styles.muted}>{siteAddress}</Text>
        </View>
      )}
    </View>
  )
}

function ItemsTable({ items }: { items: QuoteDetail["items"] }) {
  return (
    <>
      {/* minPresenceAhead: o cabeçalho não fica sozinho no pé da página, longe da primeira linha */}
      <View style={styles.tableHeader} wrap={false} minPresenceAhead={40}>
        <Text style={styles.colDescription}>Descrição</Text>
        <Text style={styles.colQuantity}>Qtd.</Text>
        <Text style={styles.colUnit}>Un.</Text>
        <Text style={styles.colPrice}>Valor unit.</Text>
        <Text style={styles.colSubtotal}>Subtotal</Text>
      </View>
      {items.map((item, index) => (
        // wrap={false}: uma linha da tabela nunca é cortada entre duas páginas
        <View key={index} style={styles.tableRow} wrap={false}>
          <View style={styles.colDescription}>
            <Text>{item.description}</Text>
            <Text style={styles.itemType}>{item.type === "PRODUCT" ? "Produto" : "Material"}</Text>
          </View>
          <Text style={styles.colQuantity}>{quantityFormat.format(item.quantity)}</Text>
          <Text style={styles.colUnit}>{MEASUREMENT_UNIT_SHORT[item.measurementUnit]}</Text>
          <Text style={styles.colPrice}>{formatCurrency(item.unitPrice)}</Text>
          <Text style={styles.colSubtotal}>{formatCurrency(item.quantity * item.unitPrice)}</Text>
        </View>
      ))}
    </>
  )
}

// Subtotal, desconto (se houver) e total de um orçamento
function Totals({ quote, totalLabel = "Total" }: { quote: QuoteDetail; totalLabel?: string }) {
  return (
    <View style={styles.totals} wrap={false}>
      <View style={styles.totalRow}>
        <Text style={styles.muted}>Subtotal</Text>
        <Text>{formatCurrency(quote.subtotal)}</Text>
      </View>
      {quote.discount > 0 && (
        <View style={styles.totalRow}>
          <Text style={styles.muted}>Desconto</Text>
          <Text>- {formatCurrency(quote.discount)}</Text>
        </View>
      )}
      <View style={styles.grandTotal}>
        <Text style={styles.bold}>{totalLabel}</Text>
        <Text style={styles.grandTotalValue}>{formatCurrency(quote.total)}</Text>
      </View>
    </View>
  )
}

function TermsBlock({ terms, title = "Condições", style = styles.notes }: { terms: Terms; title?: string; style?: typeof styles.notes }) {
  if (!terms.paymentTerms && !terms.deliveryTerms) return null
  return (
    <View style={style} wrap={false}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {terms.paymentTerms && (
        <Text style={styles.term}>
          <Text style={styles.bold}>Pagamento: </Text>
          {terms.paymentTerms}
        </Text>
      )}
      {terms.deliveryTerms && (
        <Text style={styles.term}>
          <Text style={styles.bold}>Prazo de entrega: </Text>
          {terms.deliveryTerms}
        </Text>
      )}
    </View>
  )
}

type NotesBlockProps = { notes: string | null; title?: string; style?: typeof styles.notes }

function NotesBlock({ notes, title = "Observações", style = styles.notes }: NotesBlockProps) {
  if (!notes) return null
  return (
    <View style={style} wrap={false}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text>{notes}</Text>
    </View>
  )
}

// fixed: repete em todas as páginas
function Footer({ label }: { label: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>{label}</Text>
      <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
    </View>
  )
}

// ---------- PDF do orçamento ----------

type QuoteDocumentProps = {
  quote: QuoteDetail
  customer: Customer
  company: CompanySettings | null
  logo: Logo
}

function QuoteDocument({ quote, customer, company, logo }: QuoteDocumentProps) {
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

// ---------- PDF do projeto (proposta com os ambientes escolhidos) ----------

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

function ProjectDocument({ project, quotes, customer, company, logo }: ProjectDocumentProps) {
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

// Logo da empresa convertido para PNG e reduzido: o react-pdf não lê WebP, e um logo de 5 MB deixaria o PDF enorme
async function loadLogo(logoUrl: string | null | undefined): Promise<Logo> {
  const defaultLogo = { src: DEFAULT_LOGO_PATH, ratio: DEFAULT_LOGO_RATIO }
  const image = await readImageByUrl(logoUrl)
  if (!image) return defaultLogo

  try {
    // resolveWithObject: além dos bytes, devolve largura/altura finais (usadas para calcular a proporção)
    const { data, info } = await sharp(image.bytes)
      .resize({ width: 400, height: 400, fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer({ resolveWithObject: true })
    return { src: { data, format: "png" }, ratio: info.width / info.height }
  } catch {
    // Arquivo corrompido: melhor gerar o PDF com o logo padrão do que falhar
    return defaultLogo
  }
}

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
