import { addDays, format } from "date-fns"
import type { FieldErrors } from "react-hook-form"

import type { CompanyResponse } from "@/hooks/queries/useCompany"
import type { QuoteInput } from "@/schemas/quote"

// Atalhos de validade no calendário
export const VALIDITY_PRESETS = [
  { label: "Em 7 dias", days: 7 },
  { label: "Em 15 dias", days: 15 },
  { label: "Em 30 dias", days: 30 },
]

// Abas abaixo dos dados do orçamento. fields: campos de cada aba, para marcar a aba que tem erro
export const TABS = [
  { value: "itens", fields: ["items"] },
  { value: "condicoes", fields: ["deliveryTerms", "paymentTerms", "notes"] },
  { value: "historico", fields: [] },
] as const satisfies readonly { value: string; fields: readonly (keyof QuoteInput)[] }[]
export type QuoteTab = (typeof TABS)[number]["value"]

// Valor recebido do componente de abas (texto) → aba conhecida
export function findQuoteTab(value: string): QuoteTab | undefined {
  return TABS.find((item) => item.value === value)?.value
}

export function tabHasError(tab: QuoteTab, errors: FieldErrors<QuoteInput>) {
  const fields: readonly (keyof QuoteInput)[] = TABS.find((item) => item.value === tab)?.fields ?? []
  return fields.some((field) => errors[field])
}

// Valor do Select de projeto que significa "criar um projeto novo junto com o orçamento"
export const NEW_PROJECT = "new"

// Campo vazio vira NaN com valueAsNumber; no resumo tratamos como 0
export const toNumber = (value: number) => (Number.isFinite(value) ? value : 0)

// Orçamento novo: validade = hoje + validade padrão; pagamento e entrega = condições padrão da empresa
export function newQuoteTerms(company: CompanyResponse | null) {
  return {
    validUntil: company?.defaultValidityDays ? format(addDays(new Date(), company.defaultValidityDays), "yyyy-MM-dd") : "",
    paymentTerms: company?.paymentTerms ?? "",
    deliveryTerms: company?.deliveryTerms ?? "",
  }
}
