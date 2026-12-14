"use client"

import ReactSelect, { type SingleValue } from "react-select"

import { useSelectSharedProps, type SelectCommonProps, type SelectOption } from "./useSelectSharedProps"

type SelectProps = SelectCommonProps & {
  // "" = nada selecionado
  value: string
  onChange: (value: string) => void
  // Mostra o "x" para limpar a seleção
  clearable?: boolean
}

// Seleção de uma opção, com busca
export function Select({ value, onChange, placeholder = "Selecione…", clearable = false, ...common }: SelectProps) {
  const shared = useSelectSharedProps<false>(common)
  const selected = common.options.find((option) => option.value === value) ?? null

  return (
    <ReactSelect<SelectOption, false>
      {...shared}
      value={selected}
      onChange={(option: SingleValue<SelectOption>) => onChange(option?.value ?? "")}
      placeholder={placeholder}
      isClearable={clearable}
    />
  )
}

// O MultiSelect fica no próprio arquivo; continua importável daqui
export { MultiSelect } from "./MultiSelect"
export type { SelectOption } from "./useSelectSharedProps"
