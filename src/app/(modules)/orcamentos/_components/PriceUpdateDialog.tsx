"use client"

import { Button } from "@/components/shadcn/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcn/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import { formatCurrency } from "@/utils/format"
import type { PriceUpdatePlan } from "@/utils/priceUpdates"
import { roundMoney } from "@/utils/pricing"

type PriceUpdateDialogProps = {
  // null = fechado
  plan: PriceUpdatePlan | null
  onApply: (plan: PriceUpdatePlan) => void
  onClose: () => void
}

// Mostra o que muda antes de trocar os preços do rascunho pelos atuais (nada é salvo até clicar em Salvar)
export function PriceUpdateDialog({ plan, onApply, onClose }: PriceUpdateDialogProps) {
  const difference = plan ? roundMoney(plan.subtotalAfter - plan.subtotalBefore) : 0

  return (
    <Dialog open={plan !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Atualizar preços</DialogTitle>
          <DialogDescription>Compara o preço de cada item com o preço atual do material ou produto.</DialogDescription>
        </DialogHeader>

        {plan && plan.changes.length === 0 && (
          <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
            Os preços deste orçamento já são os atuais.
          </p>
        )}

        {plan && plan.changes.length > 0 && (
          <div className="overflow-x-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">No orçamento</TableHead>
                  <TableHead className="text-right">Atual</TableHead>
                  <TableHead className="text-right">Diferença</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plan.changes.map((change) => {
                  const delta = roundMoney(change.newPrice - change.currentPrice)
                  return (
                    <TableRow key={change.index}>
                      <TableCell>{change.description}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatCurrency(change.currentPrice)}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatCurrency(change.newPrice)}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {delta > 0 ? "+" : ""}
                        {formatCurrency(delta)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {plan && plan.missing.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Sem cadastro atual, mantêm o preço: {plan.missing.map((item) => item.description).join(", ")}.
          </p>
        )}

        {plan && plan.changes.length > 0 && (
          <dl className="flex justify-between rounded-md bg-muted px-3 py-2 text-sm">
            <dt className="text-muted-foreground">Subtotal dos itens</dt>
            <dd className="tabular-nums">
              {formatCurrency(plan.subtotalBefore)} → <strong>{formatCurrency(plan.subtotalAfter)}</strong> ({difference > 0 ? "+" : ""}
              {formatCurrency(difference)})
            </dd>
          </dl>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="cursor-pointer">
              {plan?.changes.length ? "Cancelar" : "Fechar"}
            </Button>
          </DialogClose>
          {plan && plan.changes.length > 0 && (
            <Button type="button" className="cursor-pointer" onClick={() => onApply(plan)}>
              Aplicar {plan.changes.length === 1 ? "1 preço" : `${plan.changes.length} preços`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
