// "Atualizar preços" do orçamento em rascunho: compara o preço guardado em cada item com o preço atual do
// material/produto. Lógica pura (sem banco), usada pela tela do orçamento
import { calculateItemsTotal, roundMoney } from "./pricing"

type PricedItem = {
  type: "MATERIAL" | "PRODUCT"
  materialId: number | null
  productId: number | null
  description: string
  quantity: number
  unitPrice: number
}

// Preço atual por id (material: unitPrice; produto: preço calculado)
export type CurrentPrices = {
  materials: ReadonlyMap<number, number>
  products: ReadonlyMap<number, number>
}

export type PriceChange = { index: number; description: string; currentPrice: number; newPrice: number }

export type PriceUpdatePlan = {
  // Itens cujo preço mudou (index = posição no orçamento)
  changes: PriceChange[]
  // Itens cujo material/produto não existe mais: o preço fica como está
  missing: { index: number; description: string }[]
  subtotalBefore: number
  subtotalAfter: number
}

// Campos vazios no form chegam como NaN; nas contas valem 0
const finiteOr0 = (value: number) => (Number.isFinite(value) ? value : 0)

function currentPriceOf(item: PricedItem, prices: CurrentPrices) {
  if (item.type === "PRODUCT") return item.productId === null ? undefined : prices.products.get(item.productId)
  return item.materialId === null ? undefined : prices.materials.get(item.materialId)
}

export function planPriceUpdate(items: PricedItem[], prices: CurrentPrices): PriceUpdatePlan {
  const changes: PriceChange[] = []
  const missing: PriceUpdatePlan["missing"] = []

  items.forEach((item, index) => {
    const newPrice = currentPriceOf(item, prices)
    if (newPrice === undefined) missing.push({ index, description: item.description })
    else if (roundMoney(newPrice) !== roundMoney(finiteOr0(item.unitPrice)) || !Number.isFinite(item.unitPrice)) {
      changes.push({ index, description: item.description, currentPrice: finiteOr0(item.unitPrice), newPrice: roundMoney(newPrice) })
    }
  })

  const toTotalItem = (item: PricedItem, unitPrice: number) => ({ quantity: finiteOr0(item.quantity), unitPrice })
  const newPriceByIndex = new Map(changes.map((change) => [change.index, change.newPrice]))

  return {
    changes,
    missing,
    subtotalBefore: calculateItemsTotal(items.map((item) => toTotalItem(item, finiteOr0(item.unitPrice)))),
    subtotalAfter: calculateItemsTotal(
      items.map((item, index) => toTotalItem(item, newPriceByIndex.get(index) ?? finiteOr0(item.unitPrice)))
    ),
  }
}
