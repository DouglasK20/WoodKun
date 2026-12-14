"use client"

import ReactSelect, { type MultiValue } from "react-select"

import { cn } from "@/utils/cn"

import { useSelectSharedProps, type SelectCommonProps, type SelectOption } from "./useSelectSharedProps"

type MultiSelectProps = SelectCommonProps & {
  value: string[]
  onChange: (value: string[]) => void
  // true: mostra um resumo em texto ("Enviado, Aprovado" / "3 selecionados") em vez de etiquetas.
  // Bom para barras de filtro, onde o campo não pode crescer
  summary?: boolean
  // Texto do resumo quando há muitas opções marcadas. Padrão: "3 selecionados"
  summaryLabel?: (count: number) => string
}

// Seleção de várias opções. O menu fica aberto enquanto se marca, e cada opção marcada mostra um ✓
export function MultiSelect({
  value,
  onChange,
  placeholder = "Selecione…",
  summary = false,
  summaryLabel = (count) => `${count} selecionados`,
  ...common
}: MultiSelectProps) {
  const shared = useSelectSharedProps<true>(common)
  const selected = common.options.filter((option) => value.includes(option.value))
  const summaryText = selected.length <= 2 ? selected.map((option) => option.label).join(", ") : summaryLabel(selected.length)

  return (
    <ReactSelect<SelectOption, true>
      {...shared}
      isMulti
      value={selected}
      onChange={(options: MultiValue<SelectOption>) => onChange(options.map((option) => option.value))}
      // Não some com as opções marcadas da lista: elas ficam com ✓ e um clique desmarca
      hideSelectedOptions={false}
      closeMenuOnSelect={false}
      isClearable
      // Modo resumo: em vez das etiquetas, o texto vai no lugar do placeholder
      controlShouldRenderValue={!summary}
      placeholder={summary && selected.length > 0 ? summaryText : placeholder}
      classNames={{
        ...shared.classNames,
        placeholder: () => cn("truncate", summary && selected.length > 0 ? "text-foreground" : "text-muted-foreground"),
      }}
    />
  )
}
