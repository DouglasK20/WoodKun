import Link from "next/link"

import type { QuoteResponse } from "@/hooks/queries/useQuotes"

// Título do orçamento salvo com o caminho do projeto ("Casa da Kamile › Quarto"); o projeto é um link de volta.
// Projeto com o mesmo nome do orçamento (ex.: criados pela migração) mostra só o título, sem repetir
// (o atalho para o projeto continua no ícone ao lado do campo Projeto)
export function QuoteHeader({ quote }: { quote: QuoteResponse }) {
  if (quote.projectName === quote.title) return <h1 className="text-2xl font-bold">{quote.title}</h1>

  return (
    <h1 className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold">
      <Link
        href={`/projetos/cadastro?id=${quote.projectId}`}
        className="font-normal text-muted-foreground transition-colors hover:text-primary hover:underline"
      >
        {quote.projectName}
      </Link>
      <span className="font-normal text-muted-foreground" aria-hidden="true">
        ›
      </span>
      <span>{quote.title}</span>
    </h1>
  )
}
