"use client"

import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { DuplicateQuoteInput, QuoteInput } from "@/schemas/quote"
import type { QuoteDetail, QuoteListItem } from "@/services/quoteService"
import { apiFetch, type Json } from "@/utils/apiClient"

export type QuoteListResponse = Json<QuoteListItem>
export type QuoteResponse = Json<QuoteDetail>

// Chaves do cache. Invalidar ["quotes"] atualiza a lista e todos os detalhes de uma vez
export const quoteKeys = {
  all: ["quotes"] as const,
  detail: (id: number | undefined) => ["quotes", id] as const,
}

export function useQuotes() {
  return useQuery({
    queryKey: quoteKeys.all,
    queryFn: () => apiFetch<QuoteListResponse[]>("/api/quotes"),
  })
}

export function useQuote(id: number | undefined) {
  return useQuery({
    queryKey: quoteKeys.detail(id),
    // Sem id (tela de cadastro) não busca nada
    queryFn: id === undefined ? skipToken : () => apiFetch<QuoteResponse>(`/api/quotes/${id}`),
  })
}

export function useSaveQuote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: QuoteInput }) =>
      apiFetch<QuoteResponse>(id ? `/api/quotes/${id}` : "/api/quotes", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(values),
      }),
    onSuccess: (saved) => {
      // Já deixa o registro salvo no cache: ao virar a tela de edição, ela abre sem "carregando"
      queryClient.setQueryData(quoteKeys.detail(saved.id), saved)
      queryClient.invalidateQueries({ queryKey: quoteKeys.all })
      // Os totais e o status do projeto vêm dos orçamentos (e salvar pode criar um projeto novo)
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      // Os indicadores do Início são calculados a partir dos orçamentos
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

// Cria uma cópia do orçamento (rascunho, no mesmo projeto) e devolve a cópia. Com supersedeOriginal,
// o original vira "Substituído" (o invalidate de ["quotes"] atualiza o status dele na tela)
export function useDuplicateQuote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ...values }: { id: number } & DuplicateQuoteInput) =>
      apiFetch<QuoteResponse>(`/api/quotes/${id}/duplicate`, { method: "POST", body: JSON.stringify(values) }),
    onSuccess: (copy) => {
      // A cópia já fica no cache: ao abrir, a edição aparece sem "carregando"
      queryClient.setQueryData(quoteKeys.detail(copy.id), copy)
      queryClient.invalidateQueries({ queryKey: quoteKeys.all })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

export function useDeleteQuote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/quotes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quoteKeys.all })
      // Os totais e o status do projeto vêm dos orçamentos (e salvar pode criar um projeto novo)
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      // Os indicadores do Início são calculados a partir dos orçamentos
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}
