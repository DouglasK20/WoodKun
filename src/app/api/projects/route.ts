import { NextResponse } from "next/server"

import { projectSchema } from "@/schemas/project"
import { createProject, listProjects } from "@/services/projectService"
import { fieldError, parseBody, withAuth } from "@/utils/api"

// GET /api/projects
export const GET = withAuth(async () => {
  return NextResponse.json(await listProjects())
})

// POST /api/projects
export const POST = withAuth(async (request: Request) => {
  const { data, errorResponse } = await parseBody(request, projectSchema)
  if (errorResponse) return errorResponse

  const result = await createProject(data)
  if (result.invalidField) return fieldError("customerId", "Cliente não encontrado")

  return NextResponse.json(result.project, { status: 201 })
}, { projects: ["write"] })
