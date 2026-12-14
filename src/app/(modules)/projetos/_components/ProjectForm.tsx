"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Controller, FormProvider, useForm, useFormContext, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { MapPin, UserRound } from "lucide-react"
import { toast } from "sonner"

import { AddressFields } from "@/components/form/AddressFields"
import { Field } from "@/components/form/Field"
import { FormActions, type SaveIntent } from "@/components/form/FormActions"
import { FormSection } from "@/components/form/FormSection"
import { Select } from "@/components/form/Select"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { Skeleton } from "@/components/shadcn/skeleton"
import { KEEP_MOUNTED_TAB_CLASS, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs"
import { Textarea } from "@/components/shadcn/textarea"
import { useCustomers, type CustomerResponse } from "@/hooks/queries/useCustomers"
import { useProject, useSaveProject, type ProjectResponse } from "@/hooks/queries/useProjects"
import { projectSchema, type ProjectInput } from "@/schemas/project"
import { ApiError } from "@/utils/apiClient"
import { cn } from "@/utils/cn"
import { formatAddress, formatCurrency } from "@/utils/format"
import { ProjectQuotes } from "./ProjectQuotes"
import { ProjectStatusBadge } from "./ProjectStatusBadge"


type ProjectTab = "orcamentos" | "dados"

type ProjectFormProps = {
  projectId?: number
  // Cliente já escolhido no projeto novo (?cliente=)
  customerId?: number
}

export function ProjectForm({ projectId, customerId }: ProjectFormProps) {
  const project = useProject(projectId)
  const customers = useCustomers()

  if (project.isLoading || customers.isLoading) {
    return (
      <div className="space-y-6">
        {projectId && <Skeleton className="h-14 w-80" />}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-10 w-72" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    )
  }

  const error = project.error ?? customers.error
  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/projetos">Voltar para projetos</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return project.data ? (
    <ProjectView project={project.data} customers={customers.data ?? []} />
  ) : (
    <NewProjectForm
      customers={customers.data ?? []}
      initialCustomerId={customers.data?.some((customer) => customer.id === customerId) ? customerId : undefined}
    />
  )
}

// Estado do formulário e o salvar, usados pelo projeto novo e pela aba "Dados do projeto"
function useProjectForm(project?: ProjectResponse, initialCustomerId?: number) {
  const router = useRouter()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const saveProject = useSaveProject()

  const form = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    // O banco guarda null, mas os inputs trabalham com string
    defaultValues: {
      // NaN = nenhum cliente selecionado; o zod transforma isso em "Selecione o cliente"
      customerId: project?.customerId ?? initialCustomerId ?? NaN,
      name: project?.name ?? "",
      zipCode: project?.zipCode ?? "",
      street: project?.street ?? "",
      number: project?.number ?? "",
      complement: project?.complement ?? "",
      neighborhood: project?.neighborhood ?? "",
      city: project?.city ?? "",
      state: (project?.state as ProjectInput["state"]) ?? "",
      notes: project?.notes ?? "",
    },
  })

  // "stay": continua na página; "back": volta para a listagem
  function onSubmit(values: ProjectInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    saveProject.mutate(
      { id: project?.id, values },
      {
        onSuccess: (saved) => {
          toast.success(project ? "Projeto atualizado" : "Projeto cadastrado")
          if (saveIntent === "back") router.push("/projetos")
          // Projeto novo: a página vira a do projeto criado, aberta na aba de orçamentos
          else if (!project) router.replace(`/projetos/cadastro?id=${saved.id}`)
          // Edição: o form passa a considerar o que foi salvo como "sem alterações"
          else form.reset(values)
        },
        onError: (error) => {
          // Se a API recusou algum campo (400), mostra o erro embaixo do campo
          if (error instanceof ApiError && error.fieldErrors) {
            for (const [field, messages] of Object.entries(error.fieldErrors)) {
              if (messages?.[0]) form.setError(field as keyof ProjectInput, { message: messages[0] })
            }
          }
        },
      }
    )
  }

  return {
    form,
    // onSubmit do <form> (botão "Salvar" e Enter)
    submit: form.handleSubmit((values) => onSubmit(values, "stay")),
    // "Salvar e voltar"
    submitAndBack: form.handleSubmit((values) => onSubmit(values, "back")),
    intent,
    saveProject,
  }
}

type ProjectFormState = ReturnType<typeof useProjectForm>

// Erro da API + Salvar / Salvar e voltar / Cancelar
function ProjectFormActions({ state, layout }: { state: ProjectFormState; layout: "row" | "stacked" }) {
  return (
    <>
      {state.saveProject.error && <p className="text-sm text-destructive">{state.saveProject.error.message}</p>}
      <FormActions
        pending={state.saveProject.isPending}
        intent={state.intent}
        onSaveAndBack={state.submitAndBack}
        cancelHref="/projetos"
        layout={layout}
      />
    </>
  )
}

// Projeto novo: só o formulário, com os botões logo abaixo (formulário curto, como o de cliente)
function NewProjectForm({ customers, initialCustomerId }: { customers: CustomerResponse[]; initialCustomerId?: number }) {
  const state = useProjectForm(undefined, initialCustomerId)

  return (
    // FormProvider: deixa o form disponível para os campos (e o AddressFields) via useFormContext
    <FormProvider {...state.form}>
      <form noValidate onSubmit={state.submit} className="max-w-3xl space-y-6">
        <ProjectDataFields customers={customers} />
        <ProjectFormActions state={state} layout="row" />
      </form>
    </FormProvider>
  )
}

type ProjectViewProps = {
  project: ProjectResponse
  customers: CustomerResponse[]
}

// Projeto salvo: cabeçalho com a identidade, abas (orçamentos / dados) e a lateral com resumo e botões
function ProjectView({ project, customers }: ProjectViewProps) {
  const state = useProjectForm(project)
  const [tab, setTab] = useState<ProjectTab>("orcamentos")
  const address = formatAddress(project)

  return (
    <div className="space-y-6">
      {/* Dados salvos (não o que está sendo digitado na aba de dados) */}
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <ProjectStatusBadge status={project.status} />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="size-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">Cliente:</span>
            <Link href={`/clientes/cadastro?id=${project.customerId}`} className="hover:text-foreground hover:underline">
              {project.customerName}
            </Link>
          </span>
          {address && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Endereço da obra:</span>
              {address}
            </span>
          )}
        </div>
      </header>

      {/* O <form> envolve abas e lateral para os botões ficarem na lateral fixa, sempre visíveis
          (como no orçamento). A aba de orçamentos só tem links, nada que envie o form */}
      <FormProvider {...state.form}>
        <form noValidate onSubmit={state.submit} className="grid items-start gap-6 lg:grid-cols-3">
          <Tabs value={tab} onValueChange={(value) => setTab(value as ProjectTab)} className="lg:col-span-2">
            <TabsList>
              <TabsTrigger value="orcamentos">
                Orçamentos
                <span className="rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{project.quoteCount}</span>
              </TabsTrigger>
              <TabsTrigger value="dados">Dados do projeto</TabsTrigger>
            </TabsList>

            <TabsContent value="orcamentos" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
              <ProjectQuotes project={project} />
            </TabsContent>

            {/* forceMount: os campos continuam montados ao trocar de aba, sem perder o que foi digitado */}
            <TabsContent value="dados" forceMount className={cn("space-y-6", KEEP_MOUNTED_TAB_CLASS)}>
              <ProjectDataFields customers={customers} />
            </TabsContent>
          </Tabs>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <ProjectSummary project={project} />
            {/* Os botões só fazem sentido onde há o que salvar */}
            {tab === "dados" && <ProjectFormActions state={state} layout="stacked" />}
          </aside>
        </form>
      </FormProvider>
    </div>
  )
}

// Nome, cliente, observações e endereço da obra. Usa o form do pai (FormProvider)
function ProjectDataFields({ customers }: { customers: CustomerResponse[] }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<ProjectInput>()

  const customerId = useWatch({ control, name: "customerId" })
  const selectedCustomer = customers.find((customer) => customer.id === customerId)

  // A obra costuma ser na casa do cliente: copia o endereço dele para não digitar de novo
  function copyCustomerAddress() {
    if (!selectedCustomer) return
    const options = { shouldValidate: true, shouldDirty: true }
    setValue("zipCode", selectedCustomer.zipCode ?? "", options)
    setValue("street", selectedCustomer.street ?? "", options)
    setValue("number", selectedCustomer.number ?? "", options)
    setValue("complement", selectedCustomer.complement ?? "", options)
    setValue("neighborhood", selectedCustomer.neighborhood ?? "", options)
    setValue("city", selectedCustomer.city ?? "", options)
    setValue("state", (selectedCustomer.state as ProjectInput["state"]) ?? "", options)
  }

  return (
    <>
      <FormSection title="Dados do projeto">
        <Field label="Nome do projeto" htmlFor="name" error={errors.name?.message} className="sm:col-span-3">
          <Input id="name" placeholder="Ex.: Casa da Kamile" {...register("name")} />
        </Field>

        <Field label="Cliente" htmlFor="customerId" error={errors.customerId?.message} className="sm:col-span-3">
          {customers.length ? (
            <Controller
              control={control}
              name="customerId"
              render={({ field }) => (
                <Select
                  id="customerId"
                  options={customers.map((customer) => ({
                    value: String(customer.id),
                    label: customer.name,
                    description: [customer.phone, customer.city].filter(Boolean).join(" · ") || undefined,
                  }))}
                  // O Select trabalha com texto; o schema espera número (NaN = nenhum cliente)
                  value={Number.isFinite(field.value) ? String(field.value) : ""}
                  onChange={(value) => field.onChange(value === "" ? NaN : Number(value))}
                  onBlur={field.onBlur}
                  placeholder="Buscar cliente…"
                  searchable
                  invalid={!!errors.customerId}
                />
              )}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum cliente cadastrado.{" "}
              <Link href="/clientes/cadastro" className="text-primary underline">
                Cadastrar cliente
              </Link>
            </p>
          )}
        </Field>

        <Field label="Observações" htmlFor="notes" error={errors.notes?.message} className="sm:col-span-6">
          <Textarea id="notes" rows={2} placeholder="Prazos da obra, contato no local, combinados gerais…" {...register("notes")} />
        </Field>
      </FormSection>

      <FormSection title="Endereço da obra" description="Onde os móveis serão instalados. Digite o CEP para preencher automaticamente.">
        <div className="sm:col-span-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="cursor-pointer"
            disabled={!selectedCustomer}
            onClick={copyCustomerAddress}
          >
            <MapPin />
            Usar endereço do cliente
          </Button>
        </div>
        <AddressFields />
      </FormSection>
    </>
  )
}

// Números do projeto calculados pela API a partir dos orçamentos
function ProjectSummary({ project }: { project: ProjectResponse }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-5">
      <h2 className="font-semibold">Resumo</h2>
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Ambientes aprovados</dt>
          <dd className="tabular-nums">
            {/* Versões substituídas não contam como ambientes */}
            {project.approvedCount} de {project.activeCount}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Total orçado</dt>
          <dd className="tabular-nums">{formatCurrency(project.quotedTotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <dt className="font-medium">Aprovado</dt>
          <dd className="text-2xl font-bold text-primary tabular-nums">{formatCurrency(project.approvedTotal)}</dd>
        </div>
      </dl>
    </section>
  )
}
