"use client"

import { Trash2 } from "lucide-react"
import type { FieldArrayWithId, FieldErrors, UseFormRegister } from "react-hook-form"

import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import { MEASUREMENT_UNIT_SHORT } from "@/db/constants"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import type { ProductInput } from "@/schemas/product"
import { formatCurrency } from "@/utils/format"

import { toNumber } from "./toNumber"

type ProductMaterialsTableProps = {
  fields: FieldArrayWithId<ProductInput, "materials", "id">[]
  // Valores atuais (useWatch), para o subtotal acompanhar a digitação
  items: ProductInput["materials"] | undefined
  materialsById: Map<number, MaterialResponse>
  register: UseFormRegister<ProductInput>
  errors: FieldErrors<ProductInput>
  remove: (index: number) => void
}

// Materiais do produto: quantidade editável, valor unitário e subtotal de cada um
export function ProductMaterialsTable({ fields, items, materialsById, register, errors, remove }: ProductMaterialsTableProps) {
  return (
    <>
          {fields.length === 0 ? (
            <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
              Nenhum material adicionado.
            </p>
          ) : (
            <div className="overflow-hidden rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Material</TableHead>
                    <TableHead className="w-40">Quantidade</TableHead>
                    <TableHead className="text-right">Valor unit.</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields.map((field, index) => {
                    const material = materialsById.get(field.materialId)
                    const quantity = toNumber(items?.[index]?.quantity ?? 0)
                    const quantityError = errors.materials?.[index]?.quantity?.message

                    return (
                      // field.id é a chave estável gerada pelo useFieldArray (não usar o index como key)
                      <TableRow key={field.id}>
                        <TableCell className="font-medium">{material?.name ?? "Material removido"}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              aria-label={`Quantidade de ${material?.name}`}
                              className="h-9 w-24"
                              {...register(`materials.${index}.quantity`, { valueAsNumber: true })}
                            />
                            <span className="text-sm text-muted-foreground">
                              {material && MEASUREMENT_UNIT_SHORT[material.measurementUnit]}
                            </span>
                          </div>
                          {quantityError && <p className="mt-1 text-xs text-destructive">{quantityError}</p>}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {material && formatCurrency(material.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(quantity * (material?.unitPrice ?? 0))}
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
    </>
  )
}
