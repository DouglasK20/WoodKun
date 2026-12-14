"use client"

import { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data_table/_components/DataTableColumnHeader"
import type { UserListItem } from "@/hooks/queries/useUsers"
import { cn } from "@/utils/cn"

import { roleLabel } from "./roles"
import { UserActions } from "./UserActions"
import { UserNameCell } from "./UserNameCell"

export const columns: ColumnDef<UserListItem>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Nome" />,
    enableSorting: true,
    cell: ({ row }) => <UserNameCell user={row.original} />,
  },
  {
    accessorKey: "email",
    header: "E-mail",
  },
  {
    accessorKey: "role",
    header: "Papel",
    cell: ({ row }) => roleLabel(row.original.role),
  },
  {
    accessorKey: "banned",
    header: "Status",
    cell: ({ row }) => (
      <span
        className={cn(
          "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
          row.original.banned ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"
        )}
      >
        {row.original.banned ? "Bloqueado" : "Ativo"}
      </span>
    ),
  },
  {
    id: "actions",
    // Sem rótulo visível (o padrão em tabelas); o texto continua para leitores de tela
    header: () => <span className="sr-only">Ações</span>,
    meta: { align: "right" },
    cell: ({ row }) => <UserActions user={row.original} />,
  },
]
