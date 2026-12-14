// Tipos e funções de apoio compartilhados pelas partes dos PDFs
import type { Customer } from "@/db/schema"
import { formatAddress } from "@/utils/format"

// Cliente e empresa têm os mesmos campos de endereço e contato
type AddressAndContact = Pick<
  Customer,
  "document" | "phone" | "email" | "zipCode" | "street" | "number" | "complement" | "neighborhood" | "city" | "state"
>
export type Address = Parameters<typeof formatAddress>[0]

export function formatContact(entity: AddressAndContact) {
  return [entity.document, entity.phone, entity.email].filter(Boolean).join(" · ")
}

export type Terms = { paymentTerms: string | null; deliveryTerms: string | null }
