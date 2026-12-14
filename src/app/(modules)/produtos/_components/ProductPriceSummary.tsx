import { formatCurrency } from "@/utils/format"

type ProductPriceSummaryProps = {
  cost: number
  profitMargin: number
  price: number
}

// Resumo da lateral: custo dos materiais, margem e preço final
export function ProductPriceSummary({ cost, profitMargin, price }: ProductPriceSummaryProps) {
  return (
        <section className="space-y-3 rounded-lg border border-border bg-card p-5">
          <h2 className="font-semibold">Resumo</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Custo dos materiais</dt>
              <dd>{formatCurrency(cost)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Margem ({profitMargin.toLocaleString("pt-BR")}%)</dt>
              <dd>+ {formatCurrency(price - cost)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-border pt-3">
              <dt className="font-medium">Preço final</dt>
              <dd className="text-2xl font-bold text-primary">{formatCurrency(price)}</dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            O preço acompanha o valor atual dos materiais: se um material mudar de preço, o produto se atualiza.
          </p>
        </section>
  )
}
