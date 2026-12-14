// Popula o banco com dados de exemplo. Rodar com: npm run db:seed
import { auth } from "@/services/auth"
import { ensure } from "@/utils/ensure"

import { db } from "./index"
import { customers, materials, productMaterials, products, projects, quoteItems, quotes, quoteStatusHistory, users, type NewMaterial } from "./schema"

// Busca pelo nome um registro que o próprio seed acabou de inserir
function pick<T>(byName: Map<string, T>, name: string) {
  return ensure(byName.get(name), `"${name}" não encontrado nos dados de exemplo`)
}

const sampleMaterials: NewMaterial[] = [
  { name: "Chapa MDF Branco TX 15mm", description: "Chapa 2,75 x 1,85 m, dupla face", measurementUnit: "M2", unitPrice: 72.9 },
  { name: "Chapa MDF Branco TX 6mm", description: "Ideal para fundos de armário e gavetas", measurementUnit: "M2", unitPrice: 38.5 },
  { name: "Chapa MDF Carvalho Hanover 18mm", description: "Padrão madeirado, dupla face", measurementUnit: "M2", unitPrice: 98.4 },
  { name: "Chapa MDF Cru 15mm", description: "Para pintura ou estrutura interna", measurementUnit: "M2", unitPrice: 52 },
  { name: "Compensado Naval 18mm", description: "Resistente à umidade", measurementUnit: "M2", unitPrice: 115 },
  { name: "Fita de borda PVC Branca 22mm", description: null, measurementUnit: "M", unitPrice: 1.2 },
  { name: "Fita de borda PVC Carvalho Hanover 22mm", description: null, measurementUnit: "M", unitPrice: 1.8 },
  { name: "Corrediça telescópica 45cm", description: "Par, extração total", measurementUnit: "UN", unitPrice: 32.9 },
  { name: "Dobradiça com amortecedor 35mm", description: "Curva, com calço", measurementUnit: "UN", unitPrice: 14.5 },
  { name: "Puxador perfil alumínio preto", description: "Perfil tipo cava", measurementUnit: "M", unitPrice: 42 },
  { name: "Puxador concha inox 96mm", description: null, measurementUnit: "UN", unitPrice: 9.9 },
  { name: "Pé regulável plástico 10cm", description: null, measurementUnit: "UN", unitPrice: 3.5 },
  { name: "Parafuso 4,0 x 40mm", description: "Cabeça chata, caixa com 100", measurementUnit: "UN", unitPrice: 18 },
  { name: "Cola PVA para madeira 1kg", description: null, measurementUnit: "UN", unitPrice: 27.9 },
  { name: "Cantoneira metálica 30mm", description: null, measurementUnit: "UN", unitPrice: 1.5 },
]

const sampleCustomers = [
  {
    name: "Mariana Souza", phone: "(63) 99212-4410", email: "mariana.souza@email.com",
    zipCode: "77803-020", street: "Rua 7", number: "120", neighborhood: "Centro", city: "Araguaína", state: "TO",
  },
  {
    name: "Carlos Pereira", phone: "(63) 98455-7023", email: "carlos.p@email.com",
    zipCode: "77804-010", street: "Avenida Cônego João Lima", number: "845", complement: "Apto 302", neighborhood: "Centro", city: "Araguaína", state: "TO",
  },
  {
    name: "Padaria Pão Dourado", phone: "(63) 3414-2290", document: "12.345.678/0001-95",
    zipCode: "77818-530", street: "Rua das Mangueiras", number: "33", neighborhood: "Setor Couto Magalhães", city: "Araguaína", state: "TO",
  },
]

// Produtos montados pelo nome dos materiais acima (quantidade na unidade de cada material)
const sampleProducts = [
  {
    name: "Escrivaninha 1,20m",
    description: "Tampo 120 x 60 cm com uma gaveta",
    profitMargin: 80,
    materials: {
      "Chapa MDF Branco TX 15mm": 1.8,
      "Chapa MDF Branco TX 6mm": 0.3,
      "Fita de borda PVC Branca 22mm": 9,
      "Corrediça telescópica 45cm": 1,
      "Puxador concha inox 96mm": 1,
      "Parafuso 4,0 x 40mm": 1,
    },
  },
  {
    name: "Armário aéreo 80cm",
    description: "Duas portas, 80 x 35 x 60 cm",
    profitMargin: 100,
    materials: {
      "Chapa MDF Carvalho Hanover 18mm": 2.1,
      "Chapa MDF Branco TX 6mm": 0.5,
      "Fita de borda PVC Carvalho Hanover 22mm": 12,
      "Dobradiça com amortecedor 35mm": 4,
      "Puxador perfil alumínio preto": 0.8,
      "Parafuso 4,0 x 40mm": 1,
    },
  },
]

// Administrador só para desenvolvimento. Em produção, crie o primeiro administrador com: npm run user:create
const DEV_ADMIN = { name: "Administrador", email: "admin@woodkun.dev", password: "woodkun123", role: "admin" as const }

async function main() {
  if ((await db.$count(users)) === 0) {
    await auth.api.createUser({ body: DEV_ADMIN })
    console.log(`administrador de desenvolvimento criado: ${DEV_ADMIN.email} / ${DEV_ADMIN.password} (não use em produção)`)
  } else {
    console.log("users já possui registros, pulando")
  }

  // Só insere se a tabela estiver vazia, para não duplicar ao rodar de novo
  if ((await db.$count(materials)) === 0) {
    await db.insert(materials).values(sampleMaterials)
    console.log(`${sampleMaterials.length} materiais inseridos`)
  } else {
    console.log("materials já possui registros, pulando")
  }

  if ((await db.$count(customers)) === 0) {
    await db.insert(customers).values(sampleCustomers)
    console.log(`${sampleCustomers.length} clientes inseridos`)
  } else {
    console.log("customers já possui registros, pulando")
  }

  if ((await db.$count(products)) === 0) {
    const materialIds = new Map((await db.select().from(materials)).map((m) => [m.name, m.id]))

    for (const { materials: items, ...product } of sampleProducts) {
      const [{ id }] = await db.insert(products).values(product).$returningId()
      await db.insert(productMaterials).values(
        Object.entries(items).map(([name, quantity]) => ({ productId: id, materialId: pick(materialIds, name), quantity }))
      )
    }
    console.log(`${sampleProducts.length} produtos inseridos`)
  } else {
    console.log("products já possui registros, pulando")
  }

  if ((await db.$count(quotes)) === 0) {
    const customerIds = new Map((await db.select().from(customers)).map((c) => [c.name, c.id]))
    const allMaterials = new Map((await db.select().from(materials)).map((m) => [m.name, m]))
    const allProducts = new Map((await db.select().from(products)).map((p) => [p.name, p]))

    // Todo orçamento pertence a um projeto (que guarda o cliente)
    const [{ id: apartmentId }] = await db
      .insert(projects)
      .values({ customerId: pick(customerIds, "Mariana Souza"), name: "Apartamento da Mariana" })
      .$returningId()
    const [{ id: bakeryId }] = await db
      .insert(projects)
      .values({ customerId: pick(customerIds, "Padaria Pão Dourado"), name: "Reforma da loja" })
      .$returningId()

    // Preços fixos de exemplo: no orçamento o valor é uma cópia do momento, não o preço atual
    const [{ id: homeOfficeId }] = await db
      .insert(quotes)
      .values({ projectId: apartmentId, title: "Home office", status: "sent", discount: 50, validUntil: "2026-11-30" })
      .$returningId()
    await db.insert(quoteItems).values([
      { quoteId: homeOfficeId, type: "PRODUCT", productId: pick(allProducts, "Escrivaninha 1,20m").id, description: "Escrivaninha 1,20m", measurementUnit: "UN", quantity: 1, unitPrice: 385.87 },
      { quoteId: homeOfficeId, type: "PRODUCT", productId: pick(allProducts, "Armário aéreo 80cm").id, description: "Armário aéreo 80cm", measurementUnit: "UN", quantity: 2, unitPrice: 714.18 },
    ])

    const counterMdf = pick(allMaterials, "Compensado Naval 18mm")
    const counterEdge = pick(allMaterials, "Fita de borda PVC Branca 22mm")
    const [{ id: counterId }] = await db
      .insert(quotes)
      .values({ projectId: bakeryId, title: "Balcão de atendimento", status: "draft" })
      .$returningId()
    await db.insert(quoteItems).values([
      { quoteId: counterId, type: "MATERIAL", materialId: counterMdf.id, description: counterMdf.name, measurementUnit: counterMdf.measurementUnit, quantity: 4.5, unitPrice: counterMdf.unitPrice },
      { quoteId: counterId, type: "MATERIAL", materialId: counterEdge.id, description: counterEdge.name, measurementUnit: counterEdge.measurementUnit, quantity: 18, unitPrice: counterEdge.unitPrice },
    ])
    await db.insert(quoteStatusHistory).values([
      { quoteId: homeOfficeId, status: "sent" },
      { quoteId: counterId, status: "draft" },
    ])
    console.log("2 projetos e 2 orçamentos inseridos")
  } else {
    console.log("quotes já possui registros, pulando")
  }

  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
