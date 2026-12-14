"use client"

import Link from "next/link"

import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { useCustomers } from "@/hooks/queries/useCustomers"
import { useProject } from "@/hooks/queries/useProjects"

import { NewProjectForm } from "./NewProjectForm"
import { ProjectView } from "./ProjectView"

type ProjectFormProps = {
  projectId?: number
  // Cliente já escolhido no projeto novo (?cliente=)
  customerId?: number
}

export function ProjectForm({ projectId, customerId }: ProjectFormProps) {
  const project = useProject(projectId)
  const customers = useCustomers()

  if (project.isLoading || customers.isLoading) {
    return (
      <div className="space-y-6">
        {projectId && <Skeleton className="h-14 w-80" />}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-10 w-72" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    )
  }

  const error = project.error ?? customers.error
  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/projetos">Voltar para projetos</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return project.data ? (
    <ProjectView project={project.data} customers={customers.data ?? []} />
  ) : (
    <NewProjectForm
      customers={customers.data ?? []}
      initialCustomerId={customers.data?.some((customer) => customer.id === customerId) ? customerId : undefined}
    />
  )
}
