"use client"

import { KEEP_MOUNTED_TAB_CLASS, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs"
import type { CustomerResponse } from "@/hooks/queries/useCustomers"
import { useProjects } from "@/hooks/queries/useProjects"

import { CustomerFormFields } from "./CustomerFormFields"
import { CustomerProjects } from "./CustomerProjects"

// Cliente salvo: abas "Dados do cliente" (o formulário) e "Projetos" (os projetos dele)
export function CustomerView({ customer }: { customer: CustomerResponse }) {
  const projects = useProjects()
  // A listagem de projetos já está em cache na maioria das vezes; filtrar aqui evita outra rota na API
  const customerProjects = (projects.data ?? []).filter((project) => project.customerId === customer.id)

  return (
    <Tabs defaultValue="dados" className="max-w-4xl">
      <TabsList>
        <TabsTrigger value="dados">Dados do cliente</TabsTrigger>
        <TabsTrigger value="projetos">
          Projetos
          {projects.data && (
            <span className="rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{customerProjects.length}</span>
          )}
        </TabsTrigger>
      </TabsList>

      {/* forceMount: o formulário continua montado ao trocar de aba, sem perder o que foi digitado */}
      <TabsContent value="dados" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
        <CustomerFormFields customer={customer} />
      </TabsContent>

      <TabsContent value="projetos" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
        <CustomerProjects
          customerId={customer.id}
          projects={customerProjects}
          isLoading={projects.isLoading}
          error={projects.error}
        />
      </TabsContent>
    </Tabs>
  )
}
