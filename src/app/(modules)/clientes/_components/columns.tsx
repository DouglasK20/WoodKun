"use client"

import { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data_table/_components/DataTableColumnHeader"
import type { CustomerResponse } from "@/hooks/queries/useCustomers"

import { CustomerActions } from "./CustomerActions"
import { OptionalText } from "./OptionalText"

export const columns: ColumnDef<CustomerResponse>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Nome" />
    ),
    enableSorting: true,
  },
  {
    accessorKey: "phone",
    header: "Telefone",
    cell: ({ row }) => <OptionalText value={row.original.phone} />,
  },
  {
    accessorKey: "email",
    header: "E-mail",
    cell: ({ row }) => <OptionalText value={row.original.email} />,
  },
  {
    // accessorFn: a coluna mostra um valor calculado; o id é usado pela busca e ordenação
    id: "city",
    accessorFn: (customer) => [customer.city, customer.state].filter(Boolean).join("/"),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Cidade" />
    ),
    enableSorting: true,
    cell: ({ getValue }) => <OptionalText value={getValue<string>() || null} />,
  },
  {
    id: "actions",
    // Sem rótulo visível (o padrão em tabelas); o texto continua para leitores de tela
    header: () => <span className="sr-only">Ações</span>,
    meta: { align: "right" },
    cell: ({ row }) => <CustomerActions customer={row.original} />,
  },
]
