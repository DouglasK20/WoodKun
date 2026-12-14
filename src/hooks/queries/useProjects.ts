"use client"

import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { ProjectInput } from "@/schemas/project"
import type { ProjectDetail, ProjectListItem } from "@/services/projectService"
import { apiFetch, type Json } from "@/utils/apiClient"

export type ProjectListResponse = Json<ProjectListItem>
export type ProjectResponse = Json<ProjectDetail>

// Chaves do cache. Invalidar ["projects"] atualiza a lista e todos os detalhes de uma vez
export const projectKeys = {
  all: ["projects"] as const,
  detail: (id: number | undefined) => ["projects", id] as const,
}

export function useProjects() {
  return useQuery({
    queryKey: projectKeys.all,
    queryFn: () => apiFetch<ProjectListResponse[]>("/api/projects"),
  })
}

export function useProject(id: number | undefined) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    // Sem id (tela de cadastro) não busca nada
    queryFn: id === undefined ? skipToken : () => apiFetch<ProjectResponse>(`/api/projects/${id}`),
  })
}

export function useSaveProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: ProjectInput }) =>
      apiFetch<ProjectResponse>(id ? `/api/projects/${id}` : "/api/projects", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(values),
      }),
    onSuccess: (saved) => {
      // Já deixa o registro salvo no cache: ao virar a tela de edição, ela abre sem "carregando"
      queryClient.setQueryData(projectKeys.detail(saved.id), saved)
      queryClient.invalidateQueries({ queryKey: projectKeys.all })
      // Os orçamentos mostram o nome do projeto e o cliente vem dele
      queryClient.invalidateQueries({ queryKey: ["quotes"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

export function useDeleteProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/projects/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.all }),
  })
}
