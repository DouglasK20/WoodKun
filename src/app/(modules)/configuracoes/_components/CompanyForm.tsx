"use client"

import { Skeleton } from "@/components/shadcn/skeleton"
import { useCompany } from "@/hooks/queries/useCompany"

import { CompanyFormFields } from "./CompanyFormFields"

export function CompanyForm() {
  const { data: company, isLoading, error } = useCompany()

  if (isLoading) {
    return (
      <div className="max-w-3xl space-y-5">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error) return <p className="text-sm text-destructive">{error.message}</p>

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return <CompanyFormFields company={company ?? null} />
}
