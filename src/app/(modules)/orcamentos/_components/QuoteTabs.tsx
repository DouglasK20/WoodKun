"use client"

import { useFormContext, useWatch } from "react-hook-form"

import { KEEP_MOUNTED_TAB_CLASS, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs"
import type { CompanyResponse } from "@/hooks/queries/useCompany"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import type { ProductListResponse } from "@/hooks/queries/useProducts"
import type { QuoteResponse } from "@/hooks/queries/useQuotes"
import type { QuoteInput } from "@/schemas/quote"

import { findQuoteTab, tabHasError, type QuoteTab } from "./quoteFormConfig"
import { QuoteHistory } from "./QuoteHistory"
import { QuoteItemsSection } from "./QuoteItemsSection"
import { QuoteTermsSection } from "./QuoteTermsSection"
import { TabErrorDot } from "./TabErrorDot"

type QuoteTabsProps = {
  tab: QuoteTab
  onTabChange: (tab: QuoteTab) => void
  quote?: QuoteResponse
  company: CompanyResponse | null
  materials: MaterialResponse[]
  products: ProductListResponse[]
}

// Itens é o trabalho principal; condições e histórico ficam em abas ao lado. Usa o form do pai (FormProvider)
export function QuoteTabs({ tab, onTabChange, quote, company, materials, products }: QuoteTabsProps) {
  const {
    control,
    formState: { errors },
  } = useFormContext<QuoteInput>()
  const itemCount = useWatch({ control, name: "items" })?.length ?? 0

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        const next = findQuoteTab(value)
        if (next) onTabChange(next)
      }}
    >
      <TabsList>
        <TabsTrigger value="itens">
          Itens
          <span className="rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{itemCount}</span>
          {tabHasError("itens", errors) && <TabErrorDot />}
        </TabsTrigger>
        <TabsTrigger value="condicoes">
          Condições e observações
          {tabHasError("condicoes", errors) && <TabErrorDot />}
        </TabsTrigger>
        {quote && <TabsTrigger value="historico">Histórico</TabsTrigger>}
      </TabsList>

      {/* forceMount: as abas ficam montadas (só escondidas), então campos e validação seguem funcionando */}
      <TabsContent value="itens" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
        <QuoteItemsSection materials={materials} products={products} />
      </TabsContent>

      <TabsContent value="condicoes" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
        <QuoteTermsSection quote={quote} company={company} />
      </TabsContent>

      {quote && (
        <TabsContent value="historico" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
          <QuoteHistory history={quote.history} />
        </TabsContent>
      )}
    </Tabs>
  )
}
