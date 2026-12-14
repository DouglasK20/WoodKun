"use client"

import { FormProvider } from "react-hook-form"

import { FormActions } from "@/components/form/FormActions"
import type { CompanyResponse } from "@/hooks/queries/useCompany"
import type { CustomerResponse } from "@/hooks/queries/useCustomers"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import type { ProductListResponse } from "@/hooks/queries/useProducts"
import type { ProjectListResponse } from "@/hooks/queries/useProjects"
import type { QuoteResponse } from "@/hooks/queries/useQuotes"

import { QuoteDataSection } from "./QuoteDataSection"
import { QuoteExtraActions } from "./QuoteExtraActions"
import { QuoteSummary } from "./QuoteSummary"
import { QuoteTabs } from "./QuoteTabs"
import { useQuoteForm } from "./useQuoteForm"

type QuoteFormFieldsProps = {
  quote?: QuoteResponse
  customers: CustomerResponse[]
  projects: ProjectListResponse[]
  fromProjectId?: number
  materials: MaterialResponse[]
  products: ProductListResponse[]
  company: CompanyResponse | null
}

// Formulário do orçamento: dados no topo, abas abaixo e a lateral fixa com resumo e botões.
// FormProvider: as partes usam o form via useFormContext
export function QuoteFormFields({ quote, customers, projects, fromProjectId, materials, products, company }: QuoteFormFieldsProps) {
  const { form, tab, setTab, intent, saveQuote, backHref, submit } = useQuoteForm({ quote, projects, fromProjectId, company })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={submit("stay")} className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <QuoteDataSection customers={customers} projects={projects} savedProjectId={quote?.projectId} />
          <QuoteTabs tab={tab} onTabChange={setTab} quote={quote} company={company} materials={materials} products={products} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <QuoteSummary />

          {saveQuote.error && <p className="text-sm text-destructive">{saveQuote.error.message}</p>}

          <FormActions
            pending={saveQuote.isPending}
            intent={intent}
            onSaveAndBack={submit("back")}
            cancelHref={backHref}
            layout="stacked"
          />

          {quote && <QuoteExtraActions quote={quote} fromProjectId={fromProjectId} />}
        </aside>
      </form>
    </FormProvider>
  )
}
