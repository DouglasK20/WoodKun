"use client"

import Link from "next/link"

import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { useMaterials } from "@/hooks/queries/useMaterials"
import { useProduct } from "@/hooks/queries/useProducts"

import { ProductFormFields } from "./ProductFormFields"

type ProductFormProps = {
  productId?: number
}

export function ProductForm({ productId }: ProductFormProps) {
  const product = useProduct(productId)
  // A lista de materiais é necessária para o select e para mostrar nome/preço de cada item
  const materials = useMaterials()

  if (product.isLoading || materials.isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  const error = product.error ?? materials.error
  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/produtos">Voltar para produtos</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return <ProductFormFields key={product.data?.id ?? "novo"} product={product.data} materials={materials.data ?? []} />
}
