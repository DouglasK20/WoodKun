"use client"

import { ColumnDef } from "@tanstack/react-table"
import { FolderOpen, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { DataTableColumnHeader } from "@/components/data_table/_components/DataTableColumnHeader"
import { RowActionButton, RowActionLink, RowActions } from "@/components/data_table/_components/RowActions"
import { useCan } from "@/components/providers/UserProvider"
import { useDeleteProject, type ProjectListResponse } from "@/hooks/queries/useProjects"
import { formatCurrency, formatDate } from "@/utils/format"

import { ProjectStatusBadge } from "./ProjectStatusBadge"

function ProjectActions({ project }: { project: ProjectListResponse }) {
  const deleteProject = useDeleteProject()
  // Sem permissão de escrita, a linha não mostra ações (a tela do projeto e a API recusariam)
  const canEdit = useCan({ projects: ["write"] })

  function handleDelete() {
    if (!confirm(`Excluir o projeto "${project.name}"?`)) return

    deleteProject.mutate(project.id, {
      onSuccess: () => toast.success("Projeto excluído"),
      onError: (error) => toast.error(error.message),
    })
  }

  if (!canEdit) return null

  return (
    <RowActions>
      <RowActionLink href={`/projetos/cadastro?id=${project.id}`} title="Abrir" icon={FolderOpen} />
      <RowActionButton title="Excluir" icon={Trash2} destructive disabled={deleteProject.isPending} onClick={handleDelete} />
    </RowActions>
  )
}

export const columns: ColumnDef<ProjectListResponse>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Projeto" />,
    enableSorting: true,
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.name}</div>
        <div className="text-xs text-muted-foreground">
          #{row.original.id} · {row.original.quoteCount} {row.original.quoteCount === 1 ? "orçamento" : "orçamentos"}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "customerName",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Cliente" />,
    enableSorting: true,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <ProjectStatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Criado em" />,
    enableSorting: true,
    cell: ({ row }) => formatDate(row.original.createdAt),
  },
  {
    accessorKey: "quotedTotal",
    meta: { numeric: true },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Orçado" />,
    enableSorting: true,
    cell: ({ row }) => formatCurrency(row.original.quotedTotal),
  },
  {
    accessorKey: "approvedTotal",
    meta: { numeric: true },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Aprovado" />,
    enableSorting: true,
    cell: ({ row }) =>
      row.original.approvedTotal > 0 ? (
        <div className="font-medium">{formatCurrency(row.original.approvedTotal)}</div>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    id: "actions",
    // Sem rótulo visível (o padrão em tabelas); o texto continua para leitores de tela
    header: () => <span className="sr-only">Ações</span>,
    meta: { align: "right" },
    cell: ({ row }) => <ProjectActions project={row.original} />,
  },
]
