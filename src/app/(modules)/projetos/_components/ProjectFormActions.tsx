"use client"

import { FormActions } from "@/components/form/FormActions"

import type { ProjectFormState } from "./useProjectForm"

// Erro da API + Salvar / Salvar e voltar / Cancelar
export function ProjectFormActions({ state, layout }: { state: ProjectFormState; layout: "row" | "stacked" }) {
  return (
    <>
      {state.saveProject.error && <p className="text-sm text-destructive">{state.saveProject.error.message}</p>}
      <FormActions
        pending={state.saveProject.isPending}
        intent={state.intent}
        onSaveAndBack={state.submitAndBack}
        cancelHref="/projetos"
        layout={layout}
      />
    </>
  )
}
