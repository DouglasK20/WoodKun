import { NextResponse } from "next/server"
import { duplicateQuote } from "@/services/quoteService"
import { getCurrentUser } from "@/services/session"
import { notFound, parseId, withAuth } from "@/utils/api"

type RouteContext = {
  params: Promise<{ id: string }>
}

// POST /api/quotes/:id/duplicate → 201 com a cópia (rascunho, no mesmo projeto)
export const POST = withAuth(async (_request: Request, { params }: RouteContext) => {
  const id = parseId((await params).id)
  if (!id) return notFound("Orçamento não encontrado")

  // withAuth já garantiu que há usuário logado
  const user = (await getCurrentUser())!
  const result = await duplicateQuote(id, { id: user.id, name: user.name })
  if (result.notFound) return notFound("Orçamento não encontrado")

  return NextResponse.json(result.quote, { status: 201 })
}, { quotes: ["write"] })
