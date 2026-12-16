"use client"

import { Copy, FileSpreadsheet, FileText } from "lucide-react"
import { useFormContext } from "react-hook-form"

import { Button } from "@/components/shadcn/button"
import type { QuoteResponse } from "@/hooks/queries/useQuotes"
import type { QuoteInput } from "@/schemas/quote"

import { DuplicateQuoteDialog } from "./DuplicateQuoteDialog"
import { useDuplicateQuoteAction } from "./useDuplicateQuoteAction"

type QuoteExtraActionsProps = {
  quote: QuoteResponse
  fromProjectId?: number
}

// Lateral do orçamento salvo: exportar (PDF/CSV) e duplicar. Usa o form do pai para saber se há alterações não salvas
export function QuoteExtraActions({ quote, fromProjectId }: QuoteExtraActionsProps) {
  const {
    formState: { isDirty },
  } = useFormContext<QuoteInput>()
  // Duplicar abre a cópia em seguida (mantendo o "voltar" para o projeto, se veio dele)
  const duplicateAction = useDuplicateQuoteAction({ openCopy: true, fromProjectId })

  return (
    <>
      {/* Os arquivos são gerados pela API a partir do banco (só existe para orçamento salvo) */}
      <section className="space-y-3 rounded-lg border border-border bg-card p-5">
        <h2 className="font-semibold">Exportar</h2>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" asChild>
            {/* Links comuns: o navegador abre o PDF (inline) e baixa o CSV (attachment) */}
            <a href={`/api/quotes/${quote.id}/pdf`} target="_blank" rel="noopener">
              <FileText />
              PDF
            </a>
          </Button>
          <Button variant="outline" className="flex-1" asChild>
            <a href={`/api/quotes/${quote.id}/csv`}>
              <FileSpreadsheet />
              CSV
            </a>
          </Button>
        </div>
        {isDirty && (
          <p className="text-xs text-muted-foreground">
            Há alterações não salvas. A exportação usa a última versão salva.
          </p>
        )}
      </section>

      {/* Cópia para uma nova versão (ex.: outro acabamento); o diálogo pergunta se o original vira "Substituído" */}
      <Button
        type="button"
        variant="outline"
        className="w-full cursor-pointer"
        disabled={duplicateAction.isPending}
        onClick={() => duplicateAction.open(quote)}
      >
        <Copy />
        {duplicateAction.isPending ? "Duplicando…" : "Duplicar orçamento"}
      </Button>
      <DuplicateQuoteDialog
        {...duplicateAction.dialogProps}
        warning={isDirty ? "Há alterações não salvas: a cópia usa a última versão salva deste orçamento." : undefined}
      />
    </>
  )
}
