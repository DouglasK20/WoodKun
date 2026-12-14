"use client"

import { Plus } from "lucide-react"
import { useState } from "react"

import { Select } from "@/components/form/Select"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { MEASUREMENT_UNIT_SHORT } from "@/db/constants"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import { formatCurrency } from "@/utils/format"

type MaterialPickerProps = {
  // Só os materiais que ainda não estão na lista
  materials: MaterialResponse[]
  onAdd: (materialId: number, quantity: number) => void
}

// Select + quantidade + botão. Estado local, fora do react-hook-form: só vira dado do form ao clicar em Adicionar
export function MaterialPicker({ materials, onAdd }: MaterialPickerProps) {
  const [materialId, setMaterialId] = useState("")
  const [quantity, setQuantity] = useState("1")

  const parsedQuantity = Number(quantity.replace(",", "."))
  const canAdd = materialId !== "" && parsedQuantity > 0
  const selected = materials.find((material) => material.id === Number(materialId))

  function handleAdd() {
    if (!canAdd) return
    onAdd(Number(materialId), parsedQuantity)
    setMaterialId("")
    setQuantity("1")
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Select
        aria-label="Material"
        options={materials.map((material) => ({
          value: String(material.id),
          label: material.name,
          description: `${formatCurrency(material.unitPrice)}/${MEASUREMENT_UNIT_SHORT[material.measurementUnit]}`,
        }))}
        value={materialId}
        onChange={setMaterialId}
        placeholder={materials.length ? "Buscar material…" : "Todos os materiais já foram adicionados"}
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
          // Enter aqui adicionaria o material, não enviaria o formulário inteiro
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              handleAdd()
            }
          }}
          className="w-24"
        />
        <span className="w-6 text-sm text-muted-foreground">
          {selected && MEASUREMENT_UNIT_SHORT[selected.measurementUnit]}
        </span>
        <Button type="button" variant="outline" className="cursor-pointer" disabled={!canAdd} onClick={handleAdd}>
          <Plus />
          Adicionar
        </Button>
      </div>
    </div>
  )
}
