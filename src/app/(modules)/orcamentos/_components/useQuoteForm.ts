import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm, type FieldErrors } from "react-hook-form"
import { toast } from "sonner"

import type { SaveIntent } from "@/components/form/FormActions"
import { setApiFieldErrors } from "@/components/form/setApiFieldErrors"
import type { CompanyResponse } from "@/hooks/queries/useCompany"
import type { ProjectListResponse } from "@/hooks/queries/useProjects"
import { useSaveQuote, type QuoteResponse } from "@/hooks/queries/useQuotes"
import { quoteSchema, type QuoteInput } from "@/schemas/quote"

import { newQuoteTerms, TABS, tabHasError, type QuoteTab } from "./quoteFormConfig"

type UseQuoteFormOptions = {
  quote?: QuoteResponse
  projects: ProjectListResponse[]
  fromProjectId?: number
  company: CompanyResponse | null
}

// Estado do formulário do orçamento: valores iniciais, aba aberta e o salvar
export function useQuoteForm({ quote, projects, fromProjectId, company }: UseQuoteFormOptions) {
  const router = useRouter()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const [tab, setTab] = useState<QuoteTab>("itens")
  const saveQuote = useSaveQuote()

  // Projeto de onde a tela foi aberta (orçamento novo nasce nele)
  const fromProject = projects.find((project) => project.id === fromProjectId)
  // "Salvar e voltar" e "Cancelar" levam de volta ao projeto quando a tela foi aberta por ele
  const backHref = fromProjectId ? `/projetos/cadastro?id=${fromProjectId}` : "/orcamentos"

  const form = useForm<QuoteInput>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      // NaN = nenhum cliente/projeto selecionado; o zod transforma isso em "Selecione o cliente"/"Selecione o projeto"
      customerId: quote?.customerId ?? fromProject?.customerId ?? NaN,
      projectId: quote?.projectId ?? fromProject?.id ?? NaN,
      newProjectName: "",
      title: quote?.title ?? "",
      status: quote?.status ?? "draft",
      discount: quote?.discount ?? 0,
      notes: quote?.notes ?? "",
      items: quote?.items ?? [],
      // Edição: as condições salvas no orçamento. Novo: as condições padrão da empresa
      ...(quote
        ? { validUntil: quote.validUntil ?? "", paymentTerms: quote.paymentTerms ?? "", deliveryTerms: quote.deliveryTerms ?? "" }
        : newQuoteTerms(company)),
    },
  })

  // "stay": continua na página; "back": volta para a listagem
  function onSubmit(values: QuoteInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    saveQuote.mutate(
      { id: quote?.id, values },
      {
        onSuccess: (saved) => {
          toast.success(quote ? "Orçamento atualizado" : "Orçamento cadastrado")
          if (saveIntent === "back") router.push(backHref)
          // Orçamento novo: a página vira a edição do orçamento criado (salvar de novo atualiza, não duplica)
          else if (!quote) router.replace(`/orcamentos/cadastro?id=${saved.id}${fromProjectId ? `&projeto=${fromProjectId}` : ""}`)
          // Edição: o form passa a considerar o que foi salvo como "sem alterações".
          // Se um projeto novo foi criado, o form passa a apontar para ele (senão salvar de novo criaria outro)
          else form.reset({ ...values, projectId: saved.projectId, newProjectName: "" })
        },
        onError: (error) => {
          // Se a API recusou algum campo (400), mostra o erro embaixo do campo
          setApiFieldErrors(form.setError, quoteSchema, error)
        },
      }
    )
  }

  // Um erro numa aba fechada ficaria invisível: se a aba aberta não tem erro, abre a primeira que tem
  function showTabWithError(formErrors: FieldErrors<QuoteInput>) {
    if (tabHasError(tab, formErrors)) return
    const tabWithError = TABS.find((item) => tabHasError(item.value, formErrors))
    if (tabWithError) setTab(tabWithError.value)
  }
  const submit = (saveIntent: SaveIntent) => form.handleSubmit((values) => onSubmit(values, saveIntent), showTabWithError)

  return { form, tab, setTab, intent, saveQuote, backHref, submit }
}
