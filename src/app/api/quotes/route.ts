import { NextResponse } from "next/server"

import { quoteSchema } from "@/schemas/quote"
import { createQuote, listQuotes } from "@/services/quoteService"
import { fieldError, parseBody, withAuth } from "@/utils/api"

// GET /api/quotes
export const GET = withAuth(async () => {
  return NextResponse.json(await listQuotes())
})

// POST /api/quotes
export const POST = withAuth(async (request: Request, _context: unknown, user) => {
  const { data, errorResponse } = await parseBody(request, quoteSchema)
  if (errorResponse) return errorResponse

  const result = await createQuote(data, { id: user.id, name: user.name })
  if (result.invalidField === "customerId") return fieldError("customerId", "Cliente não encontrado")
  if (result.invalidField === "projectId") return fieldError("projectId", "Projeto não encontrado para este cliente")
  if (result.invalidField === "items") return fieldError("items", "Algum material ou produto da lista não existe mais")

  return NextResponse.json(result.quote, { status: 201 })
}, { quotes: ["write"] })
