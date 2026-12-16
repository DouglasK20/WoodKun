"use client"

import { ArrowRight, Copy, FileText, Plus } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { RowActionButton, RowActionLink, RowActions } from "@/components/data_table/_components/RowActions"
import { useCan } from "@/components/providers/UserProvider"
import { Button } from "@/components/shadcn/button"
import { Checkbox } from "@/components/shadcn/checkbox"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import type { ProjectResponse } from "@/hooks/queries/useProjects"
import { formatCurrency, formatDate } from "@/utils/format"
import { roundMoney } from "@/utils/pricing"

import { DuplicateQuoteDialog } from "../../orcamentos/_components/DuplicateQuoteDialog"
import { QuoteStatusBadge } from "../../orcamentos/_components/QuoteStatusBadge"
import { useDuplicateQuoteAction } from "../../orcamentos/_components/useDuplicateQuoteAction"

// Os orçamentos (um por ambiente) do projeto, cada um com o próprio status e um atalho para abri-lo
export function ProjectQuotes({ project }: { project: ProjectResponse }) {
  const canEditQuotes = useCan({ quotes: ["write"] })
  // O orçamento novo já abre com cliente e projeto preenchidos
  const newQuoteHref = `/orcamentos/cadastro?projeto=${project.id}`
  // ?projeto=: "Salvar e voltar" e "Cancelar" do orçamento voltam para este projeto
  const quoteHref = (quoteId: number) => `/orcamentos/cadastro?id=${quoteId}&projeto=${project.id}`
  // A cópia aparece nesta lista (cache invalidado); o toast tem "Abrir"
  const duplicateAction = useDuplicateQuoteAction({ fromProjectId: project.id })

  // Orçamentos marcados para entrar no PDF da proposta. Começa com todos, menos os recusados e os substituídos
  const [selectedIds, setSelectedIds] = useState(
    () =>
      new Set(
        project.quotes
          .filter((quote) => quote.status !== "rejected" && quote.status !== "superseded")
          .map((quote) => quote.id)
      )
  )
  const selected = project.quotes.filter((quote) => selectedIds.has(quote.id))
  const selectedTotal = roundMoney(selected.reduce((sum, quote) => sum + quote.total, 0))
  const allSelected = selected.length === project.quotes.length
  // Na ordem do projeto; a API também confere se os orçamentos são deste projeto
  const proposalHref = `/api/projects/${project.id}/pdf?quotes=${selected.map((quote) => quote.id).join(",")}`

  function toggle(id: number, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function toggleAll(checked: boolean) {
    setSelectedIds(new Set(checked ? project.quotes.map((quote) => quote.id) : []))
  }

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Sem título: a aba já se chama "Orçamentos" */}
        <p className="text-sm text-muted-foreground">
          Um orçamento por ambiente. Marque os que entram no PDF da proposta.
        </p>
        <div className="flex flex-wrap gap-2">
          {project.quotes.length > 0 &&
            (selected.length > 0 ? (
              <Button size="sm" variant="outline" asChild>
                {/* Link comum: o navegador abre o PDF gerado pela API (como no orçamento) */}
                <a href={proposalHref} target="_blank" rel="noopener">
                  <FileText />
                  PDF da proposta
                </a>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled title="Marque pelo menos um orçamento">
                <FileText />
                PDF da proposta
              </Button>
            ))}
          {canEditQuotes && (
            <Button size="sm" asChild>
              <Link href={newQuoteHref}>
                <Plus />
                Novo orçamento
              </Link>
            </Button>
          )}
        </div>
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
                <TableHead className="w-0 pr-0">
                  <Checkbox
                    aria-label="Incluir todos na proposta"
                    // "indeterminate": alguns marcados
                    checked={allSelected ? true : selected.length > 0 ? "indeterminate" : false}
                    onCheckedChange={(checked) => toggleAll(checked === true)}
                    className="align-middle"
                  />
                </TableHead>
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
                  <TableCell className="pr-0">
                    <Checkbox
                      aria-label={`Incluir ${quote.title} na proposta`}
                      checked={selectedIds.has(quote.id)}
                      onCheckedChange={(checked) => toggle(quote.id, checked === true)}
                      className="align-middle"
                    />
                  </TableCell>
                  <TableCell>
                    {canEditQuotes ? (
                      <Link href={quoteHref(quote.id)} className="font-medium hover:text-primary hover:underline">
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
                        <>
                          <RowActionButton
                            title="Duplicar"
                            icon={Copy}
                            disabled={duplicateAction.isPending}
                            onClick={() => duplicateAction.open(quote)}
                          />
                          <RowActionLink href={quoteHref(quote.id)} title="Abrir orçamento" icon={ArrowRight} />
                        </>
                      )}
                    </RowActions>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            {project.quotes.length > 1 && (
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  {/* Total do que está marcado: é o valor que sai no PDF da proposta */}
                  <TableCell colSpan={4} className="text-muted-foreground">
                    Total da proposta ({selected.length} de {project.quotes.length} ambientes)
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(selectedTotal)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      )}
      <DuplicateQuoteDialog {...duplicateAction.dialogProps} />
    </section>
  )
}
