import { StatDelta } from "./StatDelta"

type StatTileProps = {
  label: string
  value: string
  detail?: string
  // Variação em relação a um período (ex.: "mesmo período de outubro"): número (0.12 = +12%), null = sem base para comparar
  delta?: { value: number | null; period: string }
}

// Cartão de indicador: rótulo, valor em destaque, detalhe e variação.
// A variação usa seta + texto além da cor (cor sozinha não é acessível)
export function StatTile({ label, value, detail, delta }: StatTileProps) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
      {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      {delta && <StatDelta {...delta} />}
    </div>
  )
}
