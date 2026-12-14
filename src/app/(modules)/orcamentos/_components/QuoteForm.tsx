"use client"

import Link from "next/link"

import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { useCompany } from "@/hooks/queries/useCompany"
import { useCustomers } from "@/hooks/queries/useCustomers"
import { useMaterials } from "@/hooks/queries/useMaterials"
import { useProducts } from "@/hooks/queries/useProducts"
import { useProjects } from "@/hooks/queries/useProjects"
import { useQuote } from "@/hooks/queries/useQuotes"

import { QuoteFormFields } from "./QuoteFormFields"
import { QuoteHeader } from "./QuoteHeader"

type QuoteFormProps = {
  quoteId?: number
  // Aberto a partir da tela de um projeto (?projeto=): orçamento novo já vem nele, e voltar leva ao projeto
  fromProjectId?: number
}

export function QuoteForm({ quoteId, fromProjectId }: QuoteFormProps) {
  const quote = useQuote(quoteId)
  const customers = useCustomers()
  const projects = useProjects()
  const materials = useMaterials()
  const products = useProducts()
  // Condições padrão da empresa, usadas para preencher um orçamento novo
  const company = useCompany()

  const queries = [quote, customers, projects, materials, products, company]

  if (queries.some((query) => query.isLoading)) {
    return (
      <div className="space-y-6">
        {quoteId && <Skeleton className="h-8 w-96" />}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    )
  }

  const error = queries.find((query) => query.error)?.error
  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/orcamentos">Voltar para orçamentos</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return (
    <div className="space-y-6">
      {quote.data && <QuoteHeader quote={quote.data} />}
      <QuoteFormFields
        // key: um orçamento novo que vira edição é recriado com os dados salvos
        key={quote.data?.id ?? "novo"}
        quote={quote.data}
        customers={customers.data ?? []}
        projects={projects.data ?? []}
        fromProjectId={fromProjectId}
        materials={materials.data ?? []}
        products={products.data ?? []}
        company={company.data ?? null}
      />
    </div>
  )
}
