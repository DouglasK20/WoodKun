"use client"

import { MapPin } from "lucide-react"
import Link from "next/link"
import { Controller, useFormContext, useWatch } from "react-hook-form"

import { AddressFields } from "@/components/form/AddressFields"
import { Field } from "@/components/form/Field"
import { FormSection } from "@/components/form/FormSection"
import { Select } from "@/components/form/Select"
import { stateOrEmpty } from "@/components/form/stateOrEmpty"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { Textarea } from "@/components/shadcn/textarea"
import type { CustomerResponse } from "@/hooks/queries/useCustomers"
import type { ProjectInput } from "@/schemas/project"


// Nome, cliente, observações e endereço da obra. Usa o form do pai (FormProvider)
export function ProjectDataFields({ customers }: { customers: CustomerResponse[] }) {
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
    setValue("state", stateOrEmpty(selectedCustomer.state), options)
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
