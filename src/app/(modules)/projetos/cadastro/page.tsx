import { notFound } from "next/navigation"

import { Can, NoPermission } from "@/components/providers/UserProvider"

import { ProjectForm } from "../_components/ProjectForm"

type ProjectFormPageProps = {
  // No Next 15 os searchParams chegam como Promise
  // ?cliente= (projeto novo vindo da tela do cliente) já deixa o cliente escolhido
  searchParams: Promise<{ id?: string; cliente?: string }>
}

export default async function ProjectFormPage({ searchParams }: ProjectFormPageProps) {
  const { id, cliente } = await searchParams

  const projectId = id ? Number(id) : undefined
  if (projectId !== undefined && !Number.isInteger(projectId)) notFound()
  // Cliente inválido só é ignorado (o select fica vazio)
  const customerId = cliente && Number.isInteger(Number(cliente)) ? Number(cliente) : undefined

  return (
    <div className="space-y-6">
      {/* Num projeto salvo, o título (nome do projeto) vem do cabeçalho do ProjectForm, que tem os dados */}
      {!projectId && <h1 className="text-2xl font-bold">Novo projeto</h1>}
      <Can permission={{ projects: ["write"] }} fallback={<NoPermission message="Você não tem permissão para editar projetos." />}>
        <ProjectForm projectId={projectId} customerId={customerId} />
      </Can>
    </div>
  )
}
