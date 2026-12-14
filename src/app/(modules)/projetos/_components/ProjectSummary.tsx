import type { ProjectResponse } from "@/hooks/queries/useProjects"
import { formatCurrency } from "@/utils/format"

// Números do projeto calculados pela API a partir dos orçamentos
export function ProjectSummary({ project }: { project: ProjectResponse }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-5">
      <h2 className="font-semibold">Resumo</h2>
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Ambientes aprovados</dt>
          <dd className="tabular-nums">
            {/* Versões substituídas não contam como ambientes */}
            {project.approvedCount} de {project.activeCount}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Total orçado</dt>
          <dd className="tabular-nums">{formatCurrency(project.quotedTotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <dt className="font-medium">Aprovado</dt>
          <dd className="text-2xl font-bold text-primary tabular-nums">{formatCurrency(project.approvedTotal)}</dd>
        </div>
      </dl>
    </section>
  )
}
