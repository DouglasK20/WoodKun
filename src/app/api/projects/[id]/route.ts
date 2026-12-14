import { NextResponse } from "next/server"

import { projectSchema } from "@/schemas/project"
import { deleteProject, getProject, updateProject } from "@/services/projectService"
import { fieldError, notFound, parseBody, parseId, withAuth } from "@/utils/api"

type RouteContext = {
  // No Next 15 os params chegam como Promise
  params: Promise<{ id: string }>
}

// GET /api/projects/:id
export const GET = withAuth(async (_request: Request, { params }: RouteContext) => {
  const id = parseId((await params).id)
  const project = id && (await getProject(id))
  if (!project) return notFound("Projeto não encontrado")

  return NextResponse.json(project)
})

// PUT /api/projects/:id
export const PUT = withAuth(async (request: Request, { params }: RouteContext) => {
  const id = parseId((await params).id)
  if (!id) return notFound("Projeto não encontrado")

  const { data, errorResponse } = await parseBody(request, projectSchema)
  if (errorResponse) return errorResponse

  const result = await updateProject(id, data)
  if (result.notFound) return notFound("Projeto não encontrado")
  if (result.invalidField) return fieldError("customerId", "Cliente não encontrado")

  return NextResponse.json(result.project)
}, { projects: ["write"] })

// DELETE /api/projects/:id
export const DELETE = withAuth(async (_request: Request, { params }: RouteContext) => {
  const id = parseId((await params).id)
  if (!id) return notFound("Projeto não encontrado")

  const result = await deleteProject(id)
  if (result === "not_found") return notFound("Projeto não encontrado")
  if (result === "in_use") {
    return NextResponse.json(
      { error: "Este projeto possui orçamentos. Exclua ou mova os orçamentos antes de excluir o projeto." },
      { status: 409 }
    )
  }

  return new NextResponse(null, { status: 204 })
}, { projects: ["write"] })
