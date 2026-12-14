"use client"

import { Plus } from "lucide-react"
import { useMemo, useState } from "react"

import { Select } from "@/components/form/Select"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { MEASUREMENT_UNIT_SHORT } from "@/db/constants"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import type { ProductListResponse } from "@/hooks/queries/useProducts"
import type { QuoteItemInput } from "@/schemas/quote"
import { formatCurrency } from "@/utils/format"

type QuoteItemPickerProps = {
  materials: MaterialResponse[]
  products: ProductListResponse[]
  onAdd: (item: QuoteItemInput) => void
}

// Tipo + item + quantidade + botão. Estado local: só vira dado do form ao clicar em Adicionar
export function QuoteItemPicker({ materials, products, onAdd }: QuoteItemPickerProps) {
  const [type, setType] = useState<QuoteItemInput["type"]>("PRODUCT")
  const [selectedId, setSelectedId] = useState("")
  const [quantity, setQuantity] = useState("1")

  const options = useMemo(
    () =>
      type === "PRODUCT"
        ? products.map((product) => ({
            value: String(product.id),
            label: product.name,
            description: `${formatCurrency(product.price)}/un`,
          }))
        : materials.map((material) => ({
            value: String(material.id),
            label: material.name,
            description: `${formatCurrency(material.unitPrice)}/${MEASUREMENT_UNIT_SHORT[material.measurementUnit]}`,
          })),
    [type, materials, products]
  )

  const parsedQuantity = Number(quantity.replace(",", "."))
  const canAdd = selectedId !== "" && parsedQuantity > 0

  // Monta o item com a cópia dos dados atuais do material/produto
  function handleAdd() {
    if (!canAdd) return
    const id = Number(selectedId)

    if (type === "PRODUCT") {
      const product = products.find((p) => p.id === id)
      if (!product) return
      onAdd({
        type,
        productId: id,
        materialId: null,
        description: product.name,
        measurementUnit: "UN",
        quantity: parsedQuantity,
        unitPrice: product.price,
      })
    } else {
      const material = materials.find((m) => m.id === id)
      if (!material) return
      onAdd({
        type,
        materialId: id,
        productId: null,
        description: material.name,
        measurementUnit: material.measurementUnit,
        quantity: parsedQuantity,
        unitPrice: material.unitPrice,
      })
    }

    setSelectedId("")
    setQuantity("1")
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Select
        aria-label="Tipo de item"
        options={[
          { value: "PRODUCT", label: "Produto" },
          { value: "MATERIAL", label: "Material" },
        ]}
        value={type}
        onChange={(value) => {
          setType(value === "MATERIAL" ? "MATERIAL" : "PRODUCT")
          setSelectedId("")
        }}
        className="sm:w-36"
      />

      <Select
        aria-label="Item"
        options={options}
        value={selectedId}
        onChange={setSelectedId}
        placeholder={options.length ? `Buscar ${type === "PRODUCT" ? "produto" : "material"}…` : "Nenhum cadastrado"}
        searchable
        className="sm:flex-1"
      />

      <div className="flex items-center gap-2">
        <Input
          type="number"
          step="any"
          min="0"
          aria-label="Quantidade"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          // Enter aqui adiciona o item, não envia o formulário inteiro
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              handleAdd()
            }
          }}
          className="w-20"
        />
        <Button type="button" variant="outline" className="cursor-pointer" disabled={!canAdd} onClick={handleAdd}>
          <Plus />
          Adicionar
        </Button>
      </div>
    </div>
  )
}
