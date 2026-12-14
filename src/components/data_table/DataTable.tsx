"use client"

import type { ColumnDef, RowData, SortingState } from "@tanstack/react-table"

import { DataTableView } from "./_components/DataTableView"
import { useDataTable, type DataTableSearchConfig } from "./_components/useDataTable"

// Opções extras por coluna: { meta: { align: "right" } } alinha cabeçalho e células;
// numeric: true também alinha à direita e usa algarismos de largura fixa (os centavos ficam um embaixo do outro)
declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- os genéricos precisam ter os mesmos nomes da declaração original
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: "left" | "center" | "right"
    numeric?: boolean
  }
}

type SortConfig = {
  defaultSorting?: SortingState
  enableMultiSort?: boolean
}

type PaginationConfig = {
  pageSize?: number
  pageSizeOptions?: number[]
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[]
  data: TData[]
  // Com name, ordenação/filtros/página ficam salvos no navegador (por tabela)
  name?: string
  searchConfig?: DataTableSearchConfig<TData>
  sortConfig?: SortConfig
  paginationConfig?: PaginationConfig
  showSearch?: boolean
  showPagination?: boolean
  emptyMessage?: string
  toolbarActions?: React.ReactNode
}

export function DataTable<TData>({
  columns,
  data,
  name,
  searchConfig,
  sortConfig,
  paginationConfig = {},
  showSearch = true,
  showPagination = true,
  emptyMessage = "Nenhum resultado encontrado.",
  toolbarActions,
}: DataTableProps<TData>) {
  const table = useDataTable({
    name,
    data,
    columns,
    searchConfig,
    defaultSorting: sortConfig?.defaultSorting,
    pageSize: paginationConfig.pageSize,
  })

  return (
    <DataTableView
      table={table}
      columns={columns}
      searchConfig={searchConfig}
      showSearch={showSearch}
      showPagination={showPagination}
      emptyMessage={emptyMessage}
      toolbarActions={toolbarActions}
    />
  )
}
