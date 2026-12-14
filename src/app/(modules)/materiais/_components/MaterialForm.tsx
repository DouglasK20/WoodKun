"use client"

import Link from "next/link"

import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { useMaterial } from "@/hooks/queries/useMaterials"

import { MaterialFormFields } from "./MaterialFormFields"

type MaterialFormProps = {
  materialId?: number
}

export function MaterialForm({ materialId }: MaterialFormProps) {
  const { data: material, isLoading, error } = useMaterial(materialId)

  if (isLoading) {
    return (
      <div className="max-w-2xl space-y-5">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/materiais">Voltar para materiais</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return <MaterialFormFields key={material?.id ?? "novo"} material={material} />
}
