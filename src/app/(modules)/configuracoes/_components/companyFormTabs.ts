import type { FieldErrors } from "react-hook-form"

import { stateOrEmpty } from "@/components/form/stateOrEmpty"
import type { CompanyResponse } from "@/hooks/queries/useCompany"
import type { CompanyInput } from "@/schemas/company"

// O banco guarda null, mas os inputs trabalham com string
export function toFormValues(company: CompanyResponse | null): CompanyInput {
  return {
    name: company?.name ?? "",
    document: company?.document ?? "",
    phone: company?.phone ?? "",
    email: company?.email ?? "",
    zipCode: company?.zipCode ?? "",
    street: company?.street ?? "",
    number: company?.number ?? "",
    complement: company?.complement ?? "",
    neighborhood: company?.neighborhood ?? "",
    city: company?.city ?? "",
    state: stateOrEmpty(company?.state),
    logoUrl: company?.logoUrl ?? "",
    defaultValidityDays: company?.defaultValidityDays ?? null,
    paymentTerms: company?.paymentTerms ?? "",
    deliveryTerms: company?.deliveryTerms ?? "",
  }
}

// Abas da tela e os campos de cada uma (para achar a aba de um erro de validação)
export const TABS = [
  { value: "empresa", label: "Informações da empresa", fields: ["name", "document", "phone", "email", "logoUrl"] },
  { value: "endereco", label: "Endereço", fields: ["zipCode", "street", "number", "complement", "neighborhood", "city", "state"] },
  { value: "orcamentos", label: "Orçamentos", fields: ["defaultValidityDays", "paymentTerms", "deliveryTerms"] },
] as const satisfies readonly { value: string; label: string; fields: readonly (keyof CompanyInput)[] }[]

export type TabValue = (typeof TABS)[number]["value"]

export const tabHasError = (tab: (typeof TABS)[number], errors: FieldErrors<CompanyInput>) =>
  tab.fields.some((field) => errors[field])
