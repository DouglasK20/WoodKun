import { notFound } from "next/navigation"

import { Can, NoPermission } from "@/components/providers/UserProvider"

import { QuoteForm } from "../_components/QuoteForm"

type QuoteFormPageProps = {
  // No Next 15 os searchParams chegam como Promise
  // projeto: id do projeto de onde a tela foi aberta (orçamento novo nasce nele; voltar leva a ele)
  searchParams: Promise<{ id?: string; projeto?: string }>
}

export default async function QuoteFormPage({ searchParams }: QuoteFormPageProps) {
  const { id, projeto } = await searchParams

  const quoteId = id ? Number(id) : undefined
  if (quoteId !== undefined && !Number.isInteger(quoteId)) notFound()
  // Projeto inválido é só ignorado (o form abre sem projeto pré-selecionado)
  const fromProjectId = projeto && Number.isInteger(Number(projeto)) ? Number(projeto) : undefined

  return (
    <div className="space-y-6">
      {/* Num orçamento salvo, o título (projeto › orçamento) vem do QuoteForm, que tem os dados */}
      {!quoteId && <h1 className="text-2xl font-bold">Novo orçamento</h1>}
      <Can permission={{ quotes: ["write"] }} fallback={<NoPermission message="Você não tem permissão para editar orçamentos." />}>
        <QuoteForm quoteId={quoteId} fromProjectId={fromProjectId} />
      </Can>
    </div>
  )
}
