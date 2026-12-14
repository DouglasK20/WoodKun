"use client"

import { MapPin, UserRound } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { FormProvider } from "react-hook-form"

import { KEEP_MOUNTED_TAB_CLASS, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs"
import type { CustomerResponse } from "@/hooks/queries/useCustomers"
import type { ProjectResponse } from "@/hooks/queries/useProjects"
import { cn } from "@/utils/cn"
import { formatAddress } from "@/utils/format"

import { ProjectDataFields } from "./ProjectDataFields"
import { ProjectFormActions } from "./ProjectFormActions"
import { ProjectQuotes } from "./ProjectQuotes"
import { ProjectStatusBadge } from "./ProjectStatusBadge"
import { ProjectSummary } from "./ProjectSummary"
import { useProjectForm } from "./useProjectForm"

type ProjectTab = "orcamentos" | "dados"

type ProjectViewProps = {
  project: ProjectResponse
  customers: CustomerResponse[]
}

// Projeto salvo: cabeçalho com a identidade, abas (orçamentos / dados) e a lateral com resumo e botões
export function ProjectView({ project, customers }: ProjectViewProps) {
  const state = useProjectForm(project)
  const [tab, setTab] = useState<ProjectTab>("orcamentos")
  const address = formatAddress(project)

  return (
    <div className="space-y-6">
      {/* Dados salvos (não o que está sendo digitado na aba de dados) */}
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <ProjectStatusBadge status={project.status} />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="size-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">Cliente:</span>
            <Link href={`/clientes/cadastro?id=${project.customerId}`} className="hover:text-foreground hover:underline">
              {project.customerName}
            </Link>
          </span>
          {address && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Endereço da obra:</span>
              {address}
            </span>
          )}
        </div>
      </header>

      {/* O <form> envolve abas e lateral para os botões ficarem na lateral fixa, sempre visíveis
          (como no orçamento). A aba de orçamentos só tem links, nada que envie o form */}
      <FormProvider {...state.form}>
        <form noValidate onSubmit={state.submit} className="grid items-start gap-6 lg:grid-cols-3">
          <Tabs value={tab} onValueChange={(value) => setTab(value === "dados" ? "dados" : "orcamentos")} className="lg:col-span-2">
            <TabsList>
              <TabsTrigger value="orcamentos">
                Orçamentos
                <span className="rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{project.quoteCount}</span>
              </TabsTrigger>
              <TabsTrigger value="dados">Dados do projeto</TabsTrigger>
            </TabsList>

            <TabsContent value="orcamentos" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
              <ProjectQuotes project={project} />
            </TabsContent>

            {/* forceMount: os campos continuam montados ao trocar de aba, sem perder o que foi digitado */}
            <TabsContent value="dados" forceMount className={cn("space-y-6", KEEP_MOUNTED_TAB_CLASS)}>
              <ProjectDataFields customers={customers} />
            </TabsContent>
          </Tabs>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <ProjectSummary project={project} />
            {/* Os botões só fazem sentido onde há o que salvar */}
            {tab === "dados" && <ProjectFormActions state={state} layout="stacked" />}
          </aside>
        </form>
      </FormProvider>
    </div>
  )
}
