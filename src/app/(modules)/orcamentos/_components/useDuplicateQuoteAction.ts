"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useDuplicateQuote } from "@/hooks/queries/useQuotes"

type Options = {
  // true: abre a cópia logo depois (tela do orçamento). false: fica na lista e o toast tem o botão "Abrir"
  openCopy?: boolean
  // Projeto de onde a tela foi aberta: a cópia abre com ?projeto= para "voltar" levar a ele
  fromProjectId?: number
}

// "Duplicar" usado na listagem de orçamentos, na tela do projeto e no próprio orçamento
export function useDuplicateQuoteAction({ openCopy = false, fromProjectId }: Options = {}) {
  const router = useRouter()
  const duplicateQuote = useDuplicateQuote()

  function duplicate(quoteId: number) {
    duplicateQuote.mutate(quoteId, {
      onSuccess: (copy) => {
        const href = `/orcamentos/cadastro?id=${copy.id}${fromProjectId ? `&projeto=${fromProjectId}` : ""}`
        if (openCopy) {
          toast.success("Orçamento duplicado", { description: `Você está editando "${copy.title}".` })
          router.push(href)
        } else {
          toast.success("Orçamento duplicado", {
            description: copy.title,
            action: { label: "Abrir", onClick: () => router.push(href) },
          })
        }
      },
      onError: (error) => toast.error(error.message),
    })
  }

  return { duplicate, isPending: duplicateQuote.isPending }
}
