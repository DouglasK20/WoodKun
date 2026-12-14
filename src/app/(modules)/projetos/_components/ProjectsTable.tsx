"use client"

import { useMemo, useState } from "react"

import { DataTable } from "@/components/data_table/DataTable"
import { MultiSelect } from "@/components/form/Select"
import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type ProjectStatus } from "@/db/constants"
import { useProjects, type ProjectListResponse } from "@/hooks/queries/useProjects"

import { columns } from "./columns"

// Fora do componente para ser sempre o mesmo array (um [] novo a cada render faria a tabela recalcular)
const EMPTY: ProjectListResponse[] = []

type ProjectsTableProps = {
  toolbarActions?: React.ReactNode
}

export function ProjectsTable({ toolbarActions }: ProjectsTableProps) {
  const { data, isLoading, isError, error, refetch } = useProjects()
  // Nenhum marcado = todos os status
  const [statuses, setStatuses] = useState<ProjectStatus[]>([])

  const filtered = useMemo(
    () => (statuses.length ? (data ?? EMPTY).filter((project) => statuses.includes(project.status)) : (data ?? EMPTY)),
    [data, statuses]
  )

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-card p-6 text-center">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" className="cursor-pointer" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    )
  }

  return (
    <DataTable
      name="projetos"
      data={filtered}
      columns={columns}
      searchConfig={{
        columnIds: ["name", "customerName"],
        placeholder: "Buscar por projeto ou cliente…",
      }}
      emptyMessage={statuses.length ? "Nenhum projeto com os status selecionados." : "Nenhum projeto cadastrado."}
      toolbarActions={
        <div className="flex items-center gap-2">
          <MultiSelect
            aria-label="Filtrar por status"
            options={PROJECT_STATUSES.map((value) => ({ value, label: PROJECT_STATUS_LABEL[value] }))}
            value={statuses}
            onChange={(values) => setStatuses(PROJECT_STATUSES.filter((status) => values.includes(status)))}
            placeholder="Todos os status"
            summary
            summaryLabel={(count) => `${count} status`}
            className="w-56"
          />
          {toolbarActions}
        </div>
      }
    />
  )
}
