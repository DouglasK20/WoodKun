"use client"

import Link from "next/link"
import { ArrowRight, FileText, Plus } from "lucide-react"

import { RowActionLink, RowActions } from "@/components/data_table/_components/RowActions"
import { useCan } from "@/components/providers/UserProvider"
import { Button } from "@/components/shadcn/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import type { ProjectResponse } from "@/hooks/queries/useProjects"
import { formatCurrency, formatDate } from "@/utils/format"
import { QuoteStatusBadge } from "../../orcamentos/_components/QuoteStatusBadge"

// Os orçamentos (um por ambiente) do projeto, cada um com o próprio status e um atalho para abri-lo
export function ProjectQuotes({ project }: { project: ProjectResponse }) {
  const canEditQuotes = useCan({ quotes: ["write"] })
  // O orçamento novo já abre com cliente e projeto preenchidos
  const newQuoteHref = `/orcamentos/cadastro?projeto=${project.id}`

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Sem título: a aba já se chama "Orçamentos" */}
        <p className="text-sm text-muted-foreground">Um orçamento por ambiente, cada um aprovado separadamente.</p>
        {canEditQuotes && (
          <Button size="sm" asChild>
            <Link href={newQuoteHref}>
              <Plus />
              Novo orçamento
            </Link>
          </Button>
        )}
      </div>

      {project.quotes.length === 0 ? (
        <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          Nenhum orçamento neste projeto.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Ambiente</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {project.quotes.map((quote) => (
                <TableRow key={quote.id}>
                  <TableCell>
                    {canEditQuotes ? (
                      <Link href={`/orcamentos/cadastro?id=${quote.id}`} className="font-medium hover:text-primary hover:underline">
                        {quote.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{quote.title}</span>
                    )}
                    <div className="text-xs text-muted-foreground">
                      #{quote.id} · {quote.itemCount} {quote.itemCount === 1 ? "item" : "itens"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <QuoteStatusBadge status={quote.status} />
                  </TableCell>
                  <TableCell>
                    {quote.validUntil ? formatDate(quote.validUntil) : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCurrency(quote.total)}</TableCell>
                  <TableCell>
                    <RowActions>
                      <RowActionLink href={`/api/quotes/${quote.id}/pdf`} title="Abrir PDF" icon={FileText} external />
                      {canEditQuotes && (
                        <RowActionLink href={`/orcamentos/cadastro?id=${quote.id}`} title="Abrir orçamento" icon={ArrowRight} />
                      )}
                    </RowActions>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            {project.quotes.length > 1 && (
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={3} className="text-muted-foreground">
                    Total orçado ({project.quotes.length} ambientes)
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(project.quotedTotal)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      )}
    </section>
  )
}
