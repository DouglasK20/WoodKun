import { notFound } from "next/navigation"
import { ProjectForm } from "../_components/ProjectForm"
import { Can, NoPermission } from "@/components/providers/UserProvider"

type ProjectFormPageProps = {
  // No Next 15 os searchParams chegam como Promise
  searchParams: Promise<{ id?: string }>
}

export default async function ProjectFormPage({ searchParams }: ProjectFormPageProps) {
  const { id } = await searchParams

  const projectId = id ? Number(id) : undefined
  if (projectId !== undefined && !Number.isInteger(projectId)) notFound()

  return (
    <div className="space-y-6">
      {/* Num projeto salvo, o título (nome do projeto) vem do cabeçalho do ProjectForm, que tem os dados */}
      {!projectId && <h1 className="text-2xl font-bold">Novo projeto</h1>}
      <Can permission={{ projects: ["write"] }} fallback={<NoPermission message="Você não tem permissão para editar projetos." />}>
        <ProjectForm projectId={projectId} />
      </Can>
    </div>
  )
}
