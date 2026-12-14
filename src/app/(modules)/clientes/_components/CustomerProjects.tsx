"use client"

import { Plus } from "lucide-react"
import Link from "next/link"

import { useCan } from "@/components/providers/UserProvider"
import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import type { ProjectListResponse } from "@/hooks/queries/useProjects"
import { formatCurrency, formatDate } from "@/utils/format"

import { ProjectStatusBadge } from "../../projetos/_components/ProjectStatusBadge"

type CustomerProjectsProps = {
  customerId: number
  projects: ProjectListResponse[]
  isLoading: boolean
  error: Error | null
}

// Projetos do cliente (aba "Projetos" da tela do cliente), com status e totais, e o atalho para um projeto novo
export function CustomerProjects({ customerId, projects, isLoading, error }: CustomerProjectsProps) {
  const canEditProjects = useCan({ projects: ["write"] })

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Cada projeto agrupa os orçamentos de uma obra deste cliente.</p>
        {canEditProjects && (
          <Button size="sm" asChild>
            {/* O projeto novo já abre com este cliente escolhido */}
            <Link href={`/projetos/cadastro?cliente=${customerId}`}>
              <Plus />
              Novo projeto
            </Link>
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : projects.length === 0 ? (
        <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          Nenhum projeto para este cliente.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Projeto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead className="text-right">Orçado</TableHead>
                <TableHead className="text-right">Aprovado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell>
                    <Link
                      href={`/projetos/cadastro?id=${project.id}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {project.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {project.quoteCount} {project.quoteCount === 1 ? "orçamento" : "orçamentos"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <ProjectStatusBadge status={project.status} />
                  </TableCell>
                  <TableCell>{formatDate(project.createdAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(project.quotedTotal)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {project.approvedTotal > 0 ? formatCurrency(project.approvedTotal) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  )
}
