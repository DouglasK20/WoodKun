"use client"

import Link from "next/link"

import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { useCustomer } from "@/hooks/queries/useCustomers"

import { CustomerFormFields } from "./CustomerFormFields"
import { CustomerView } from "./CustomerView"

type CustomerFormProps = {
  customerId?: number
}

export function CustomerForm({ customerId }: CustomerFormProps) {
  const { data: customer, isLoading, error } = useCustomer(customerId)

  if (isLoading) {
    return (
      <div className="max-w-3xl space-y-5">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/clientes">Voltar para clientes</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  if (!customer) return <CustomerFormFields key="novo" />
  return <CustomerView key={customer.id} customer={customer} />
}
