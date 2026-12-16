"use client"

import { flexRender, type ColumnDef, type ColumnMeta, type Table as TableType } from "@tanstack/react-table"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import { cn } from "@/utils/cn"

import { DataTablePagination } from "./DataTablePagination"
import { DataTableToolbar } from "./DataTableToolbar"
import { searchColumnIds, type DataTableSearchConfig } from "./useDataTable"

function alignClass<TData, TValue>(meta: ColumnMeta<TData, TValue> | undefined) {
  const align = meta?.numeric ? "right" : meta?.align
  return cn(align === "right" && "text-right", align === "center" && "text-center", meta?.numeric && "tabular-nums")
}

type DataTableViewProps<TData> = {
  table: TableType<TData>
  columns: ColumnDef<TData, unknown>[]
  searchConfig?: DataTableSearchConfig<TData>
  showSearch: boolean
  showPagination: boolean
  emptyMessage: string
  toolbarActions?: React.ReactNode
}

// Busca + ações, a tabela e a paginação
export function DataTableView<TData>({
  table,
  columns,
  searchConfig,
  showSearch,
  showPagination,
  emptyMessage,
  toolbarActions,
}: DataTableViewProps<TData>) {
  const filterColumnIds = searchColumnIds(searchConfig)

  const searchPlaceholder = searchConfig?.placeholder ?? "Buscar…"
  const hasSearchColumns = filterColumnIds.length > 0
  const globalFilter = table.getState().globalFilter ?? ""
  const showToolbarSearch = showSearch && hasSearchColumns
  // Há registros, mas a busca escondeu todos: a mensagem fala da busca, não de "nenhum cadastrado"
  const emptyText =
    globalFilter && table.getCoreRowModel().rows.length > 0 ? `Nenhum resultado para "${globalFilter}".` : emptyMessage

  return (
    <div className="space-y-4">
      {(showToolbarSearch || toolbarActions) && (
        <div className="flex items-center justify-between gap-2">
          {showToolbarSearch ? (
            <DataTableToolbar
              value={globalFilter}
              onChange={(v) => table.setGlobalFilter(v)}
              placeholder={searchPlaceholder}
              className="w-full max-w-sm"
            />
          ) : (
            <div />
          )}
          {toolbarActions}
        </div>
      )}
      <div className="overflow-hidden rounded-lg border border-wood-border bg-wood-background">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-wood-border hover:bg-transparent"
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn("bg-wood-muted/50 border-b-2 border-wood-border font-medium", alignClass(header.column.columnDef.meta))}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          {/* key = linhas exibidas: muda com busca/filtro/ordenação/página, e o React recria o corpo (com fade) */}
          <TableBody
            key={table.getRowModel().rows.map((row) => row.id).join(",")}
            className="animate-in fade-in duration-200"
          >
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={
                    row.getIsSelected() && "selected"
                  }
                  className="border-wood-border hover:bg-wood-muted/50 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn("border-wood-border", alignClass(cell.column.columnDef.meta))}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyText}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {showPagination && (
        <DataTablePagination table={table} />
      )}
    </div>
  )
}
