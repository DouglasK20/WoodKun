"use client"

import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnPinningState,
  type FilterFn,
  type PaginationState,
  type Row,
  type SortingState,
} from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"

import { loadTableState, saveTableState, tableStorageKey } from "./tableStorage"

export type DataTableSearchConfig<TData> = {
  placeholder?: string
  columnId?: string
  columnIds?: string[]
  filterFn?: FilterFn<TData>
}

type UseDataTableOptions<TData> = {
  // Com name, ordenação/filtros/página ficam salvos no navegador (por tabela)
  name?: string
  data: TData[]
  columns: ColumnDef<TData, unknown>[]
  searchConfig?: DataTableSearchConfig<TData>
  defaultSorting?: SortingState
  pageSize?: number
}

// Colunas em que a busca procura (columnIds ou columnId)
export function searchColumnIds<TData>(searchConfig?: DataTableSearchConfig<TData>) {
  if (searchConfig?.columnIds?.length) return searchConfig.columnIds
  if (searchConfig?.columnId) return [searchConfig.columnId]
  return []
}

// Busca em várias colunas: a linha aparece se alguma delas contém o texto
function createMultiColumnFilter<TData>(columnIds: string[]) {
  return (row: Row<TData>, _columnId: string, filterValue: string) => {
    if (!filterValue || filterValue.trim() === "") return true
    const lower = filterValue.toLowerCase().trim()
    return columnIds.some((colId) => {
      const val = row.getValue(colId)
      return val != null && String(val).toLowerCase().includes(lower)
    })
  }
}

// Estado da tabela (ordenação, filtros, fixação de colunas, página e busca) + a instância do TanStack Table
export function useDataTable<TData>({
  name,
  data,
  columns,
  searchConfig,
  defaultSorting = [],
  pageSize = 10,
}: UseDataTableOptions<TData>) {
  const storageKey = name ? tableStorageKey(name) : null
  const saved = storageKey ? loadTableState(storageKey) : null

  const [sorting, setSorting] = useState<SortingState>(saved?.sorting ?? defaultSorting)
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(saved?.columnFilters ?? [])
  const [columnPinning, setColumnPinning] = useState<ColumnPinningState>(saved?.columnPinning ?? { left: [], right: [] })
  const [pagination, setPagination] = useState<PaginationState>(saved?.pagination ?? { pageIndex: 0, pageSize })
  const [globalFilter, setGlobalFilter] = useState<string>(saved?.globalFilter ?? "")

  const globalFilterFn = useMemo(() => {
    if (searchConfig?.filterFn) return searchConfig.filterFn
    const columnIds = searchColumnIds(searchConfig)
    return columnIds.length > 0 ? createMultiColumnFilter<TData>(columnIds) : "includesString"
  }, [searchConfig])

  useEffect(() => {
    if (!storageKey) return
    saveTableState(storageKey, { sorting, columnFilters, columnPinning, pagination, globalFilter })
  }, [storageKey, sorting, columnFilters, columnPinning, pagination, globalFilter])

  return useReactTable<TData>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnPinningChange: setColumnPinning,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn,
    state: { sorting, columnFilters, columnPinning, pagination, globalFilter },
  })
}
