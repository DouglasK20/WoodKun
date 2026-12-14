"use client"

import { FormProvider } from "react-hook-form"

import type { CustomerResponse } from "@/hooks/queries/useCustomers"

import { ProjectDataFields } from "./ProjectDataFields"
import { ProjectFormActions } from "./ProjectFormActions"
import { useProjectForm } from "./useProjectForm"

// Projeto novo: só o formulário, com os botões logo abaixo (formulário curto, como o de cliente)
export function NewProjectForm({ customers, initialCustomerId }: { customers: CustomerResponse[]; initialCustomerId?: number }) {
  const state = useProjectForm(undefined, initialCustomerId)

  return (
    // FormProvider: deixa o form disponível para os campos (e o AddressFields) via useFormContext
    <FormProvider {...state.form}>
      <form noValidate onSubmit={state.submit} className="max-w-3xl space-y-6">
        <ProjectDataFields customers={customers} />
        <ProjectFormActions state={state} layout="row" />
      </form>
    </FormProvider>
  )
}
