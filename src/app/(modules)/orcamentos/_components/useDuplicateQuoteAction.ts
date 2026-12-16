"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { canBeSuperseded, type QuoteStatus } from "@/db/constants"
import { useDuplicateQuote } from "@/hooks/queries/useQuotes"

type Options = {
  // true: abre a cópia logo depois (tela do orçamento). false: fica na lista e o toast tem o botão "Abrir"
  openCopy?: boolean
  // Projeto de onde a tela foi aberta: a cópia abre com ?projeto= para "voltar" levar a ele
  fromProjectId?: number
}

// O que o diálogo precisa saber do orçamento a duplicar
export type DuplicateTarget = { id: number; title: string; status: QuoteStatus }

// "Duplicar" usado na listagem de orçamentos, na tela do projeto e no próprio orçamento.
// open(quote) abre o DuplicateQuoteDialog (ligado com dialogProps), onde se escolhe substituir ou não o original
export function useDuplicateQuoteAction({ openCopy = false, fromProjectId }: Options = {}) {
  const router = useRouter()
  const duplicateQuote = useDuplicateQuote()
  const [target, setTarget] = useState<DuplicateTarget | null>(null)
  const [supersede, setSupersede] = useState(false)

  function open(quote: DuplicateTarget) {
    setTarget(quote)
    // Nova versão costuma substituir a anterior: já vem marcado quando é permitido
    setSupersede(canBeSuperseded(quote.status))
  }

  function confirm() {
    if (!target) return
    const supersedeOriginal = supersede && canBeSuperseded(target.status)

    duplicateQuote.mutate(
      { id: target.id, supersedeOriginal },
      {
        onSuccess: (copy) => {
          setTarget(null)
          const href = `/orcamentos/cadastro?id=${copy.id}${fromProjectId ? `&projeto=${fromProjectId}` : ""}`
          const superseded = supersedeOriginal ? ` "${target.title}" foi marcado como Substituído.` : ""
          if (openCopy) {
            toast.success("Orçamento duplicado", { description: `Você está editando "${copy.title}".${superseded}` })
            router.push(href)
          } else {
            toast.success("Orçamento duplicado", {
              description: `${copy.title}.${superseded}`,
              action: { label: "Abrir", onClick: () => router.push(href) },
            })
          }
        },
        onError: (error) => toast.error(error.message),
      }
    )
  }

  return {
    open,
    isPending: duplicateQuote.isPending,
    dialogProps: {
      quote: target,
      supersede,
      onSupersedeChange: setSupersede,
      pending: duplicateQuote.isPending,
      onConfirm: confirm,
      onClose: () => setTarget(null),
    },
  }
}
