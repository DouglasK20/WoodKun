import { format, parseISO } from "date-fns"

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

export function formatCurrency(value: number) {
  return currency.format(value)
}

// "01/11/2026 às 18:20"
export function formatDateTime(value: string) {
  return format(parseISO(value), "dd/MM/yyyy 'às' HH:mm")
}

// Aceita "AAAA-MM-DD" ou data/hora ISO vindas da API
export function formatDate(value: string) {
  return format(parseISO(value), "dd/MM/yyyy")
}

type Address = {
  street: string | null
  number: string | null
  complement: string | null
  neighborhood: string | null
  city: string | null
  state: string | null
  zipCode: string | null
}

// "Rua X, 10, ap 2 · Centro - Curitiba/PR · CEP 80000-000" (só as partes preenchidas; "" sem endereço)
export function formatAddress(entity: Address) {
  const streetLine = [entity.street, entity.number, entity.complement].filter(Boolean).join(", ")
  const cityLine = [entity.neighborhood, [entity.city, entity.state].filter(Boolean).join("/")]
    .filter(Boolean)
    .join(" - ")
  return [streetLine, cityLine, entity.zipCode && `CEP ${entity.zipCode}`].filter(Boolean).join(" · ")
}
