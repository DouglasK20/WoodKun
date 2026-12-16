import { NextResponse } from "next/server"

import { duplicateQuoteSchema } from "@/schemas/quote"
import { duplicateQuote } from "@/services/quoteService"
import { fieldError, notFound, parseBody, parseId, withAuth } from "@/utils/api"

type RouteContext = {
  params: Promise<{ id: string }>
}

// POST /api/quotes/:id/duplicate { supersedeOriginal } → 201 com a cópia (rascunho, no mesmo projeto)
export const POST = withAuth(async (request: Request, { params }: RouteContext, user) => {
  const id = parseId((await params).id)
  if (!id) return notFound("Orçamento não encontrado")

  const { data, errorResponse } = await parseBody(request, duplicateQuoteSchema)
  if (errorResponse) return errorResponse

  const result = await duplicateQuote(id, { id: user.id, name: user.name }, data)
  if (result.notFound) return notFound("Orçamento não encontrado")
  if (result.cannotSupersede) {
    return fieldError("supersedeOriginal", "Só orçamentos em rascunho, enviados ou recusados podem ser substituídos")
  }

  return NextResponse.json(result.quote, { status: 201 })
}, { quotes: ["write"] })
