"use client"

import { RefreshCw, Trash2 } from "lucide-react"
import { useFieldArray, useFormContext, useWatch } from "react-hook-form"

import { FormSection } from "@/components/form/FormSection"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import { MEASUREMENT_UNIT_SHORT } from "@/db/constants"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import type { ProductListResponse } from "@/hooks/queries/useProducts"
import type { QuoteInput } from "@/schemas/quote"
import { formatCurrency } from "@/utils/format"

import { PriceUpdateDialog } from "./PriceUpdateDialog"
import { toNumber } from "./quoteFormConfig"
import { QuoteItemPicker } from "./QuoteItemPicker"
import { usePriceUpdate } from "./usePriceUpdate"

type QuoteItemsSectionProps = {
  materials: MaterialResponse[]
  products: ProductListResponse[]
}

// Aba "Itens": escolher item + tabela com descrição, quantidade e valor editáveis. Usa o form do pai (FormProvider)
export function QuoteItemsSection({ materials, products }: QuoteItemsSectionProps) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<QuoteInput>()
  const { fields, append, remove } = useFieldArray({ control, name: "items" })
  // Re-renderiza quando os itens mudam, para os subtotais acompanharem a digitação
  const items = useWatch({ control, name: "items" })
  const itemsError = errors.items?.message ?? errors.items?.root?.message
  // Só rascunho: um orçamento enviado/aprovado mantém os preços que o cliente viu
  const status = useWatch({ control, name: "status" })
  const priceUpdate = usePriceUpdate(materials, products)

  return (
    <FormSection
      title="Itens"
      description="Os valores ficam congelados no orçamento: mudar o preço de um material depois não altera este orçamento."
      grid={false}
      actions={
        status === "draft" &&
        fields.length > 0 && (
          <Button type="button" variant="outline" size="sm" className="cursor-pointer" onClick={priceUpdate.open}>
            <RefreshCw />
            Atualizar preços
          </Button>
        )
      }
    >
      <QuoteItemPicker materials={materials} products={products} onAdd={append} />

      {fields.length === 0 ? (
        <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          Nenhum item adicionado.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-56">Descrição</TableHead>
                <TableHead className="w-36">Quantidade</TableHead>
                <TableHead className="w-32">Valor unit. (R$)</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((field, index) => {
                const item = items?.[index]
                const itemErrors = errors.items?.[index]
                const unit = MEASUREMENT_UNIT_SHORT[field.measurementUnit]

                return (
                  // field.id é a chave estável gerada pelo useFieldArray (não usar o index como key)
                  <TableRow key={field.id} className="align-top">
                    <TableCell>
                      <Input
                        aria-label="Descrição"
                        className="h-9"
                        {...register(`items.${index}.description`)}
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        {field.type === "PRODUCT" ? "Produto" : "Material"}
                      </p>
                      {itemErrors?.description && (
                        <p className="text-xs text-destructive">{itemErrors.description.message}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          aria-label="Quantidade"
                          className="h-9 w-20"
                          {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                        />
                        <span className="text-sm text-muted-foreground">{unit}</span>
                      </div>
                      {itemErrors?.quantity && (
                        <p className="mt-1 text-xs text-destructive">{itemErrors.quantity.message}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        aria-label="Valor unitário"
                        className="h-9 w-28"
                        {...register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                      />
                      {itemErrors?.unitPrice && (
                        <p className="mt-1 text-xs text-destructive">{itemErrors.unitPrice.message}</p>
                      )}
                    </TableCell>
                    <TableCell className="pt-4 text-right font-medium">
                      {formatCurrency(toNumber(item?.quantity ?? 0) * toNumber(item?.unitPrice ?? 0))}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        title="Remover"
                        className="cursor-pointer text-destructive hover:text-destructive"
                        onClick={() => remove(index)}
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {itemsError && <p className="text-sm text-destructive">{itemsError}</p>}
      <PriceUpdateDialog {...priceUpdate.dialogProps} />
    </FormSection>
  )
}
