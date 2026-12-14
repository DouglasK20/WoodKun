import { BRAZILIAN_STATES, type BrazilianState } from "@/db/constants"

// UF salva no banco (texto ou null) → valor do campo "state" dos formulários: uma UF da lista ou ""
export function stateOrEmpty(value: string | null | undefined): BrazilianState | "" {
  return BRAZILIAN_STATES.find((state) => state === value) ?? ""
}
