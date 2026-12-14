import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import type { SaveIntent } from "@/components/form/FormActions"
import { setApiFieldErrors } from "@/components/form/setApiFieldErrors"
import { stateOrEmpty } from "@/components/form/stateOrEmpty"
import { useSaveProject, type ProjectResponse } from "@/hooks/queries/useProjects"
import { projectSchema, type ProjectInput } from "@/schemas/project"

// Estado do formulário e o salvar, usados pelo projeto novo e pela aba "Dados do projeto"
export function useProjectForm(project?: ProjectResponse, initialCustomerId?: number) {
  const router = useRouter()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const saveProject = useSaveProject()

  const form = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    // O banco guarda null, mas os inputs trabalham com string
    defaultValues: {
      // NaN = nenhum cliente selecionado; o zod transforma isso em "Selecione o cliente"
      customerId: project?.customerId ?? initialCustomerId ?? NaN,
      name: project?.name ?? "",
      zipCode: project?.zipCode ?? "",
      street: project?.street ?? "",
      number: project?.number ?? "",
      complement: project?.complement ?? "",
      neighborhood: project?.neighborhood ?? "",
      city: project?.city ?? "",
      state: stateOrEmpty(project?.state),
      notes: project?.notes ?? "",
    },
  })

  // "stay": continua na página; "back": volta para a listagem
  function onSubmit(values: ProjectInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    saveProject.mutate(
      { id: project?.id, values },
      {
        onSuccess: (saved) => {
          toast.success(project ? "Projeto atualizado" : "Projeto cadastrado")
          if (saveIntent === "back") router.push("/projetos")
          // Projeto novo: a página vira a do projeto criado, aberta na aba de orçamentos
          else if (!project) router.replace(`/projetos/cadastro?id=${saved.id}`)
          // Edição: o form passa a considerar o que foi salvo como "sem alterações"
          else form.reset(values)
        },
        onError: (error) => {
          // Se a API recusou algum campo (400), mostra o erro embaixo do campo
          setApiFieldErrors(form.setError, projectSchema, error)
        },
      }
    )
  }

  return {
    form,
    // onSubmit do <form> (botão "Salvar" e Enter)
    submit: form.handleSubmit((values) => onSubmit(values, "stay")),
    // "Salvar e voltar"
    submitAndBack: form.handleSubmit((values) => onSubmit(values, "back")),
    intent,
    saveProject,
  }
}

export type ProjectFormState = ReturnType<typeof useProjectForm>
