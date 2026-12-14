"use client"

import { useFormContext } from "react-hook-form"

import { Field } from "@/components/form/Field"
import { FormSection } from "@/components/form/FormSection"
import { Input } from "@/components/shadcn/input"
import { Textarea } from "@/components/shadcn/textarea"
import type { CompanyResponse } from "@/hooks/queries/useCompany"
import type { QuoteResponse } from "@/hooks/queries/useQuotes"
import type { QuoteInput } from "@/schemas/quote"

type QuoteTermsSectionProps = {
  quote?: QuoteResponse
  company: CompanyResponse | null
}

// Aba "Condições e observações". Usa o form do pai (FormProvider)
export function QuoteTermsSection({ quote, company }: QuoteTermsSectionProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<QuoteInput>()

  return (
    <FormSection
      title="Condições e observações"
      description={
        !quote && (company?.paymentTerms || company?.deliveryTerms)
          ? "Preenchidas com as condições padrão da empresa. Altere se este orçamento for diferente."
          : "Saem no PDF do orçamento."
      }
    >
      <Field label="Prazo de entrega" htmlFor="deliveryTerms" error={errors.deliveryTerms?.message} className="sm:col-span-6">
        <Input id="deliveryTerms" placeholder="Ex.: 30 dias úteis após a aprovação do projeto" {...register("deliveryTerms")} />
      </Field>
      <Field label="Forma de pagamento" htmlFor="paymentTerms" error={errors.paymentTerms?.message} className="sm:col-span-6">
        <Textarea id="paymentTerms" rows={2} placeholder="Ex.: 50% na aprovação e 50% na entrega" {...register("paymentTerms")} />
      </Field>
      <Field label="Observações" htmlFor="notes" error={errors.notes?.message} className="sm:col-span-6">
        <Textarea id="notes" rows={3} placeholder="Detalhes do projeto, acabamentos, combinados com o cliente…" {...register("notes")} />
      </Field>
    </FormSection>
  )
}
