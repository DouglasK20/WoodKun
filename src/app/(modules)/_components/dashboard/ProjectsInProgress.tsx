import { ArrowRight, FolderKanban } from "lucide-react"
import Link from "next/link"

import type { Dashboard } from "@/services/dashboardService"
import { formatCurrency } from "@/utils/format"

import { ProjectStatusBadge } from "../../projetos/_components/ProjectStatusBadge"

type ProjectInProgress = Dashboard["projectsInProgress"][number]

type ProjectsInProgressProps = {
  projects: ProjectInProgress[]
  // Total de projetos em negociação (o card mostra só os de maior valor)
  totalCount: number
}

// Projetos com ambientes ainda em aberto (rascunho ou enviado): o que falta fechar, do maior valor para o menor
export function ProjectsInProgress({ projects, totalCount }: ProjectsInProgressProps) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <FolderKanban className="size-4 text-primary" />
            Projetos em negociação
          </h2>
          <p className="text-sm text-muted-foreground">Com ambientes em rascunho ou enviados, pelo valor em aberto</p>
        </div>
        <Link href="/projetos" className="flex items-center gap-1 text-sm text-primary hover:underline">
          {totalCount > projects.length ? `Ver todos (${totalCount})` : "Ver projetos"}
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {projects.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nenhum projeto com orçamentos em aberto.</p>
      ) : (
        <ul className="divide-y divide-border">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projetos/cadastro?id=${project.id}`}
                className="-mx-2 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-md px-2 py-2.5 hover:bg-accent sm:grid-cols-[1fr_auto_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{project.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{project.customerName}</p>
                </div>
                <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                  <ProjectStatusBadge status={project.status} />
                  <span className="tabular-nums">
                    {project.approvedCount} de {project.activeCount} aprovados
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium tabular-nums">{formatCurrency(project.openTotal)}</p>
                  <p className="text-xs text-muted-foreground">
                    em aberto · {project.openCount} {project.openCount === 1 ? "ambiente" : "ambientes"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
