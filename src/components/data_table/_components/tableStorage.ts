import type { ColumnFiltersState, ColumnPinningState, PaginationState, SortingState } from "@tanstack/react-table"

// Estado da tabela salvo no navegador (ordenação, filtros, página, busca), por tabela (prop `name`)
export type PersistedTableState = {
  sorting: SortingState
  columnFilters: ColumnFiltersState
  columnPinning: ColumnPinningState
  pagination: PaginationState
  globalFilter?: string
}

const STORAGE_KEY_PREFIX = "datatable-"

export function tableStorageKey(name: string) {
  return `${STORAGE_KEY_PREFIX}${name}`
}

// O localStorage pode ter qualquer coisa (versão antiga, edição manual): só aceita o formato esperado
function isPersistedTableState(value: unknown): value is PersistedTableState {
  if (typeof value !== "object" || value === null) return false
  return (
    "sorting" in value &&
    Array.isArray(value.sorting) &&
    "columnFilters" in value &&
    Array.isArray(value.columnFilters) &&
    "columnPinning" in value &&
    typeof value.columnPinning === "object" &&
    value.columnPinning !== null &&
    "pagination" in value &&
    typeof value.pagination === "object" &&
    value.pagination !== null
  )
}

export function loadTableState(key: string): PersistedTableState | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(key)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return isPersistedTableState(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveTableState(key: string, state: PersistedTableState) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    // ignore
  }
}
