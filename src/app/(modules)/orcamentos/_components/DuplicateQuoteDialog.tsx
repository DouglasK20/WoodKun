"use client"

import { Button } from "@/components/shadcn/button"
import { Checkbox } from "@/components/shadcn/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcn/dialog"
import { canBeSuperseded, QUOTE_STATUS_LABEL } from "@/db/constants"

import type { DuplicateTarget } from "./useDuplicateQuoteAction"

type DuplicateQuoteDialogProps = {
  // null = fechado
  quote: DuplicateTarget | null
  supersede: boolean
  onSupersedeChange: (supersede: boolean) => void
  pending: boolean
  onConfirm: () => void
  onClose: () => void
  // Aviso extra (ex.: alterações não salvas no formulário aberto)
  warning?: string
}

// Confirma a duplicação e pergunta se o original deve virar "Substituído" (nova versão do mesmo ambiente)
export function DuplicateQuoteDialog({
  quote,
  supersede,
  onSupersedeChange,
  pending,
  onConfirm,
  onClose,
  warning,
}: DuplicateQuoteDialogProps) {
  const canSupersede = quote ? canBeSuperseded(quote.status) : false

  return (
    <Dialog open={quote !== null} onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Duplicar orçamento</DialogTitle>
          <DialogDescription>
            Cria uma cópia de &ldquo;{quote?.title}&rdquo; no mesmo projeto, como rascunho, com os mesmos itens e
            preços.
          </DialogDescription>
        </DialogHeader>

        {canSupersede ? (
          <label htmlFor="supersede-original" className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3">
            <Checkbox
              id="supersede-original"
              checked={supersede}
              onCheckedChange={(checked) => onSupersedeChange(checked === true)}
              className="mt-0.5"
            />
            <span className="space-y-1">
              <span className="block text-sm font-medium">Marcar o original como Substituído</span>
              <span className="block text-xs text-muted-foreground">
                O original continua no projeto, mas sai dos totais, do status do projeto e da proposta.
              </span>
            </span>
          </label>
        ) : (
          quote && (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              O original está {QUOTE_STATUS_LABEL[quote.status].toLowerCase()} e continua como está.
            </p>
          )
        )}

        {warning && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{warning}</p>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="cursor-pointer" disabled={pending}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="button" className="cursor-pointer" disabled={pending} onClick={onConfirm}>
            {pending ? "Duplicando…" : "Duplicar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
