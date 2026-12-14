import { Plus } from "lucide-react"
import Link from "next/link"

import { Can } from "@/components/providers/UserProvider"
import { Button } from "@/components/shadcn/button"

import { ProjectsTable } from "./_components/ProjectsTable"

// Os dados são buscados no client pela API (React Query), a página só monta a estrutura
export default function ProjectsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Projetos</h1>

      <ProjectsTable
        toolbarActions={
          <Can permission={{ projects: ["write"] }}>
            <Button asChild>
              <Link href="/projetos/cadastro">
                <Plus />
                Novo projeto
              </Link>
            </Button>
          </Can>
        }
      />
    </div>
  )
}
