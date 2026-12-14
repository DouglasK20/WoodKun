"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Controller, FormProvider, useForm, type FieldErrors } from "react-hook-form"
import { toast } from "sonner"

import { AddressFields } from "@/components/form/AddressFields"
import { Field } from "@/components/form/Field"
import { FormSection } from "@/components/form/FormSection"
import { ImageUpload } from "@/components/form/ImageUpload"
import { setApiFieldErrors } from "@/components/form/setApiFieldErrors"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { KEEP_MOUNTED_TAB_CLASS, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs"
import { Textarea } from "@/components/shadcn/textarea"
import { useSaveCompany, type CompanyResponse } from "@/hooks/queries/useCompany"
import { companySchema, type CompanyInput } from "@/schemas/company"
import { cn } from "@/utils/cn"
import { maskDocument, maskPhone, withMask } from "@/utils/masks"

import { TABS, tabHasError, toFormValues, type TabValue } from "./companyFormTabs"

export function CompanyFormFields({ company }: { company: CompanyResponse | null }) {
  const saveCompany = useSaveCompany()
  const [activeTab, setActiveTab] = useState<TabValue>("empresa")

  const form = useForm<CompanyInput>({
    resolver: zodResolver(companySchema),
    defaultValues: toFormValues(company),
  })
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = form

  // Um erro numa aba fechada ficaria invisível: abre a primeira aba que tem erro
  function showFirstTabWithError(formErrors: FieldErrors<CompanyInput>) {
    const tab = TABS.find((item) => tabHasError(item, formErrors))
    if (tab) setActiveTab(tab.value)
  }

  function onSubmit(values: CompanyInput) {
    saveCompany.mutate(values, {
      // reset com o que foi salvo: o form volta a ficar "sem alterações" (isDirty = false)
      onSuccess: (saved) => {
        reset(toFormValues(saved))
        toast.success("Configurações salvas")
      },
      onError: (error) => {
        // Se a API recusou algum campo (400), mostra o erro embaixo do campo e abre a aba dele
        const fields = setApiFieldErrors(form.setError, companySchema, error)
        const tab = TABS.find((item) => item.fields.some((field) => fields.includes(field)))
        if (tab) setActiveTab(tab.value)
      },
    })
  }

  return (
    // FormProvider: deixa o form disponível para o AddressFields via useFormContext
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit(onSubmit, showFirstTabWithError)} className="max-w-3xl space-y-6">
        {!company && (
          <p className="rounded-lg border border-info/30 bg-info/10 p-4 text-sm text-info">
            Preencha os dados da sua marcenaria. Eles aparecem no cabeçalho dos orçamentos em PDF.
          </p>
        )}

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(TABS.find((tab) => tab.value === value)?.value ?? "empresa")}>
          <TabsList className="h-auto flex-wrap">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                {/* Ponto vermelho: esta aba tem campo com erro */}
                {tabHasError(tab, errors) && (
                  <>
                    <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
                    <span className="sr-only">(contém erros)</span>
                  </>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* forceMount: as abas ficam montadas (só escondidas), então campos e validação seguem funcionando */}
          <TabsContent value="empresa" forceMount className={cn("space-y-6", KEEP_MOUNTED_TAB_CLASS)}>
            <FormSection title="Dados da empresa">
              <Field label="Nome da empresa" htmlFor="name" error={errors.name?.message} className="sm:col-span-4">
                <Input id="name" placeholder="Nome fantasia ou razão social" {...register("name")} />
              </Field>

              <Field label="CNPJ/CPF" htmlFor="document" error={errors.document?.message} className="sm:col-span-2">
                <Input id="document" inputMode="numeric" {...withMask(register("document"), maskDocument)} />
              </Field>

              <Field label="Telefone" htmlFor="phone" error={errors.phone?.message} className="sm:col-span-2">
                <Input id="phone" inputMode="tel" placeholder="(00) 00000-0000" {...withMask(register("phone"), maskPhone)} />
              </Field>

              <Field label="E-mail" htmlFor="email" error={errors.email?.message} className="sm:col-span-4">
                <Input id="email" type="email" placeholder="contato@suamarcenaria.com" {...register("email")} />
              </Field>
            </FormSection>

            <FormSection title="Logo" description="Aparece no cabeçalho dos orçamentos em PDF. Sem logo, é usado o do WoodKun.">
              <Field label="Logo" htmlFor="logoUrl" error={errors.logoUrl?.message} className="sm:col-span-6">
                {/* Controller: liga ao form um componente que não é <input> nativo (não funciona com register) */}
                <Controller
                  control={control}
                  name="logoUrl"
                  render={({ field }) => <ImageUpload id="logoUrl" value={field.value} onChange={field.onChange} />}
                />
              </Field>
            </FormSection>
          </TabsContent>

          <TabsContent value="endereco" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
            <FormSection title="Endereço" description="Digite o CEP para preencher o endereço automaticamente.">
              <AddressFields />
            </FormSection>
          </TabsContent>

          <TabsContent value="orcamentos" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
            <FormSection
              title="Condições padrão do orçamento"
              description="Já vêm preenchidas em todo orçamento novo e saem no PDF. Dá para alterar em cada orçamento."
            >
              <Field label="Validade padrão (dias)" htmlFor="defaultValidityDays" error={errors.defaultValidityDays?.message} className="sm:col-span-2">
                <Input
                  id="defaultValidityDays"
                  type="number"
                  min="1"
                  max="365"
                  step="1"
                  placeholder="Ex.: 15"
                  // Vazio = sem validade padrão (null); senão o número de dias
                  {...register("defaultValidityDays", { setValueAs: (value) => (value === "" || value === null ? null : Number(value)) })}
                />
              </Field>

              <Field label="Prazo de entrega" htmlFor="deliveryTerms" error={errors.deliveryTerms?.message} className="sm:col-span-4">
                <Input id="deliveryTerms" placeholder="Ex.: 30 dias úteis após a aprovação do projeto" {...register("deliveryTerms")} />
              </Field>

              <Field label="Forma de pagamento" htmlFor="paymentTerms" error={errors.paymentTerms?.message} className="sm:col-span-6">
                <Textarea
                  id="paymentTerms"
                  rows={2}
                  placeholder="Ex.: 50% na aprovação e 50% na entrega. Pix, boleto ou cartão em até 10x."
                  {...register("paymentTerms")}
                />
              </Field>
            </FormSection>
          </TabsContent>
        </Tabs>

        {saveCompany.error && <p className="text-sm text-destructive">{saveCompany.error.message}</p>}

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saveCompany.isPending || !isDirty} className="cursor-pointer">
            {saveCompany.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
