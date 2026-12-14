"use client"

import { FolderOpen } from "lucide-react"
import Link from "next/link"
import { Controller, useFormContext, useWatch } from "react-hook-form"

import { DatePicker } from "@/components/form/DatePicker"
import { Field } from "@/components/form/Field"
import { FormSection } from "@/components/form/FormSection"
import { Select } from "@/components/form/Select"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { QUOTE_STATUSES, QUOTE_STATUS_LABEL } from "@/db/constants"
import type { CustomerResponse } from "@/hooks/queries/useCustomers"
import type { ProjectListResponse } from "@/hooks/queries/useProjects"
import type { QuoteInput } from "@/schemas/quote"

import { NEW_PROJECT, VALIDITY_PRESETS } from "./quoteFormConfig"

type QuoteDataSectionProps = {
  customers: CustomerResponse[]
  projects: ProjectListResponse[]
  // Projeto salvo no orçamento (atalho "Abrir projeto"); undefined num orçamento novo
  savedProjectId?: number
}

// "Dados do orçamento": cliente, projeto (ou novo projeto), título, status e validade. Usa o form do pai (FormProvider)
export function QuoteDataSection({ customers, projects, savedProjectId }: QuoteDataSectionProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<QuoteInput>()

  // Os projetos do cliente escolhido. Cliente sem projetos já começa com "Novo projeto"
  const customerId = useWatch({ control, name: "customerId" })
  const projectId = useWatch({ control, name: "projectId" })
  const customerProjects = projects.filter((project) => project.customerId === customerId)

  return (
    <FormSection title="Dados do orçamento">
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
                onChange={(value) => {
                  const id = value === "" ? NaN : Number(value)
                  field.onChange(id)
                  // Trocou o cliente: o projeto escolhido era do cliente anterior.
                  // Sem projetos, já fica em "Novo projeto"; com projetos, a pessoa escolhe
                  const hasProjects = projects.some((project) => project.customerId === id)
                  setValue("projectId", Number.isFinite(id) && !hasProjects ? null : NaN, { shouldDirty: true })
                }}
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

      <Field label="Projeto" htmlFor="projectId" error={errors.projectId?.message} className="sm:col-span-3">
        <div className="flex items-center gap-1">
          <Controller
            control={control}
            name="projectId"
            render={({ field }) => (
              <Select
                id="projectId"
                options={[
                  ...customerProjects.map((project) => ({
                    value: String(project.id),
                    label: project.name,
                    description: `${project.quoteCount} ${project.quoteCount === 1 ? "orçamento" : "orçamentos"}`,
                  })),
                  { value: NEW_PROJECT, label: "+ Novo projeto" },
                ]}
                // null = projeto novo; NaN = nada escolhido
                value={field.value === null ? NEW_PROJECT : Number.isFinite(field.value) ? String(field.value) : ""}
                onChange={(value) => field.onChange(value === NEW_PROJECT ? null : value === "" ? NaN : Number(value))}
                onBlur={field.onBlur}
                placeholder={Number.isFinite(customerId) ? "Selecione o projeto…" : "Escolha o cliente primeiro"}
                disabled={!Number.isFinite(customerId)}
                searchable
                invalid={!!errors.projectId}
                className="min-w-0 flex-1"
              />
            )}
          />
          {/* Atalho para o resumo do projeto salvo (não aparece enquanto a troca de projeto não foi salva) */}
          {savedProjectId !== undefined && projectId === savedProjectId && (
            <Button
              variant="ghost"
              size="icon"
              asChild
              title="Abrir projeto"
              // Mesmo visual dos ícones de ação das tabelas: pequeno, cinza, ganha cor no hover
              className="size-8 shrink-0 self-center text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-4"
            >
              <Link href={`/projetos/cadastro?id=${savedProjectId}`} aria-label="Abrir projeto">
                <FolderOpen />
              </Link>
            </Button>
          )}
        </div>
      </Field>

      {projectId === null && (
        <Field label="Nome do novo projeto" htmlFor="newProjectName" error={errors.newProjectName?.message} className="sm:col-span-6">
          <Input id="newProjectName" placeholder="Ex.: Casa da Kamile" {...register("newProjectName")} />
        </Field>
      )}

      <Field label="Título" htmlFor="title" error={errors.title?.message} className="sm:col-span-6">
        <Input id="title" placeholder="Ex.: Cozinha, Quarto do casal" {...register("title")} />
      </Field>

      <Field label="Status" htmlFor="status" error={errors.status?.message} className="sm:col-span-3">
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <Select
              id="status"
              options={QUOTE_STATUSES.map((status) => ({ value: status, label: QUOTE_STATUS_LABEL[status] }))}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </Field>

      <Field label="Válido até" htmlFor="validUntil" error={errors.validUntil?.message} className="sm:col-span-3">
        <Controller
          control={control}
          name="validUntil"
          render={({ field }) => (
            <DatePicker
              id="validUntil"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="Sem validade"
              presets={VALIDITY_PRESETS}
              invalid={!!errors.validUntil}
            />
          )}
        />
      </Field>
    </FormSection>
  )
}
