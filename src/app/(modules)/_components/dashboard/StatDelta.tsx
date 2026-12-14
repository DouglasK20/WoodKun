import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"

import { cn } from "@/utils/cn"

// Variação do indicador: seta + texto além da cor (cor sozinha não é acessível)
export function StatDelta({ value, period }: { value: number | null; period: string }) {
  if (value === null) {
    return <p className="text-xs text-muted-foreground">Sem dados no {period} para comparar</p>
  }

  const percent = Math.round(value * 100)
  const direction = percent > 0 ? "up" : percent < 0 ? "down" : "flat"
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus

  return (
    <p
      className={cn(
        "flex items-center gap-1 text-xs font-medium",
        direction === "up" && "text-success",
        direction === "down" && "text-destructive",
        direction === "flat" && "text-muted-foreground"
      )}
    >
      <Icon className="size-3.5" />
      {percent > 0 ? "+" : ""}
      {percent}% <span className="font-normal text-muted-foreground">vs {period}</span>
    </p>
  )
}
