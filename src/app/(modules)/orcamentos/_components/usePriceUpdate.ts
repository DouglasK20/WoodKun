"use client"

import { useState } from "react"
import { useFormContext } from "react-hook-form"
import { toast } from "sonner"

import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import type { ProductListResponse } from "@/hooks/queries/useProducts"
import type { QuoteInput } from "@/schemas/quote"
import { planPriceUpdate, type PriceUpdatePlan } from "@/utils/priceUpdates"

// "Atualizar preços" do rascunho: monta a comparação com os preços atuais e, ao aplicar, troca os valores no form
// (só vão para o banco quando o orçamento for salvo, como qualquer outra alteração)
export function usePriceUpdate(materials: MaterialResponse[], products: ProductListResponse[]) {
  const { getValues, setValue } = useFormContext<QuoteInput>()
  const [plan, setPlan] = useState<PriceUpdatePlan | null>(null)

  function open() {
    setPlan(
      planPriceUpdate(getValues("items"), {
        materials: new Map(materials.map((material) => [material.id, material.unitPrice])),
        products: new Map(products.map((product) => [product.id, product.price])),
      })
    )
  }

  function apply(toApply: PriceUpdatePlan) {
    for (const change of toApply.changes) {
      setValue(`items.${change.index}.unitPrice`, change.newPrice, { shouldDirty: true, shouldValidate: true })
    }
    setPlan(null)
    toast.success(toApply.changes.length === 1 ? "1 preço atualizado" : `${toApply.changes.length} preços atualizados`, {
      description: "Salve o orçamento para manter os novos preços.",
    })
  }

  return { open, dialogProps: { plan, onApply: apply, onClose: () => setPlan(null) } }
}
