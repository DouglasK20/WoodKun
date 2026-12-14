"use client"

import { useFormContext, useWatch } from "react-hook-form"

import { Input } from "@/components/shadcn/input"
import type { QuoteInput } from "@/schemas/quote"
import { formatCurrency } from "@/utils/format"
import { calculateItemsTotal, calculateQuoteTotal } from "@/utils/pricing"

import { toNumber } from "./quoteFormConfig"

// Resumo da lateral: subtotal, desconto (editável) e total, calculados ao vivo. Usa o form do pai (FormProvider)
export function QuoteSummary() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<QuoteInput>()

  // Re-renderiza quando itens ou desconto mudam, para o resumo acompanhar a digitação
  const items = useWatch({ control, name: "items" })
  const discount = useWatch({ control, name: "discount" })

  const subtotal = calculateItemsTotal(
    (items ?? []).map((item) => ({ quantity: toNumber(item.quantity), unitPrice: toNumber(item.unitPrice) }))
  )
  const total = calculateQuoteTotal(subtotal, toNumber(discount))

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-5">
      <h2 className="font-semibold">Resumo</h2>
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{formatCurrency(subtotal)}</dd>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <dt>
              <label htmlFor="discount" className="text-muted-foreground">
                Desconto (R$)
              </label>
            </dt>
            <dd>
              <Input
                id="discount"
                type="number"
                step="0.01"
                min="0"
                className="h-9 w-32 text-right"
                {...register("discount", { valueAsNumber: true })}
              />
            </dd>
          </div>
          {errors.discount && <p className="text-right text-xs text-destructive">{errors.discount.message}</p>}
        </div>
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <dt className="font-medium">Total</dt>
          <dd className="text-2xl font-bold text-primary">{formatCurrency(total)}</dd>
        </div>
      </dl>
    </section>
  )
}
