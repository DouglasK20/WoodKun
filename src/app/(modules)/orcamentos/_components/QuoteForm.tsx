"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Controller, useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { addDays, format } from "date-fns"
import { Copy, FileSpreadsheet, FileText, FolderOpen, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { DatePicker } from "@/components/form/DatePicker"
import { Field } from "@/components/form/Field"
import { FormActions, type SaveIntent } from "@/components/form/FormActions"
import { FormSection } from "@/components/form/FormSection"
import { Select } from "@/components/form/Select"
import { Button } from "@/components/shadcn/button"
import { Input } from "@/components/shadcn/input"
import { Skeleton } from "@/components/shadcn/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table"
import { KEEP_MOUNTED_TAB_CLASS, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs"
import { Textarea } from "@/components/shadcn/textarea"
import { MEASUREMENT_UNIT_SHORT, QUOTE_STATUSES, QUOTE_STATUS_LABEL } from "@/db/constants"
import { useCompany, type CompanyResponse } from "@/hooks/queries/useCompany"
import { useCustomers, type CustomerResponse } from "@/hooks/queries/useCustomers"
import { useMaterials, type MaterialResponse } from "@/hooks/queries/useMaterials"
import { useProducts, type ProductListResponse } from "@/hooks/queries/useProducts"
import { useProjects, type ProjectListResponse } from "@/hooks/queries/useProjects"
import { useQuote, useSaveQuote, type QuoteResponse } from "@/hooks/queries/useQuotes"
import { quoteSchema, type QuoteInput, type QuoteItemInput } from "@/schemas/quote"
import { ApiError } from "@/utils/apiClient"
import { formatCurrency } from "@/utils/format"
import { calculateItemsTotal, calculateQuoteTotal } from "@/utils/pricing"
import { QuoteHistory } from "./QuoteHistory"
import { useDuplicateQuoteAction } from "./useDuplicateQuoteAction"

// Atalhos de validade no calendário
const VALIDITY_PRESETS = [
  { label: "Em 7 dias", days: 7 },
  { label: "Em 15 dias", days: 15 },
  { label: "Em 30 dias", days: 30 },
]

// Abas abaixo dos dados do orçamento. fields: campos de cada aba, para marcar a aba que tem erro
const TABS = [
  { value: "itens", fields: ["items"] },
  { value: "condicoes", fields: ["deliveryTerms", "paymentTerms", "notes"] },
  { value: "historico", fields: [] },
] as const satisfies readonly { value: string; fields: readonly (keyof QuoteInput)[] }[]
type QuoteTab = (typeof TABS)[number]["value"]

const tabHasError = (tab: QuoteTab, errors: FieldErrors<QuoteInput>) =>
  TABS.find((item) => item.value === tab)!.fields.some((field) => errors[field])


// Valor do Select de projeto que significa "criar um projeto novo junto com o orçamento"
const NEW_PROJECT = "new"

type QuoteFormProps = {
  quoteId?: number
  // Aberto a partir da tela de um projeto (?projeto=): orçamento novo já vem nele, e voltar leva ao projeto
  fromProjectId?: number
}

export function QuoteForm({ quoteId, fromProjectId }: QuoteFormProps) {
  const quote = useQuote(quoteId)
  const customers = useCustomers()
  const projects = useProjects()
  const materials = useMaterials()
  const products = useProducts()
  // Condições padrão da empresa, usadas para preencher um orçamento novo
  const company = useCompany()

  const queries = [quote, customers, projects, materials, products, company]

  if (queries.some((query) => query.isLoading)) {
    return (
      <div className="space-y-6">
        {quoteId && <Skeleton className="h-8 w-96" />}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    )
  }

  const error = queries.find((query) => query.error)?.error
  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{error.message}</p>
        <Button variant="outline" asChild>
          <Link href="/orcamentos">Voltar para orçamentos</Link>
        </Button>
      </div>
    )
  }

  // Só monta o formulário depois de ter os dados, porque o react-hook-form lê os defaultValues uma vez só
  return (
    <div className="space-y-6">
      {quote.data && <QuoteHeader quote={quote.data} />}
      <QuoteFormFields
        // key: um orçamento novo que vira edição é recriado com os dados salvos
        key={quote.data?.id ?? "novo"}
        quote={quote.data}
        customers={customers.data ?? []}
        projects={projects.data ?? []}
        fromProjectId={fromProjectId}
        materials={materials.data ?? []}
        products={products.data ?? []}
        company={company.data ?? null}
      />
    </div>
  )
}

// Título do orçamento salvo com o caminho do projeto ("Casa da Kamile › Quarto"); o projeto é um link de volta.
// Projeto com o mesmo nome do orçamento (ex.: criados pela migração) mostra só o título, sem repetir
// (o atalho para o projeto continua no ícone ao lado do campo Projeto)
function QuoteHeader({ quote }: { quote: QuoteResponse }) {
  if (quote.projectName === quote.title) return <h1 className="text-2xl font-bold">{quote.title}</h1>

  return (
    <h1 className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold">
      <Link
        href={`/projetos/cadastro?id=${quote.projectId}`}
        className="font-normal text-muted-foreground transition-colors hover:text-primary hover:underline"
      >
        {quote.projectName}
      </Link>
      <span className="font-normal text-muted-foreground" aria-hidden="true">
        ›
      </span>
      <span>{quote.title}</span>
    </h1>
  )
}

type QuoteFormFieldsProps = {
  quote?: QuoteResponse
  customers: CustomerResponse[]
  projects: ProjectListResponse[]
  fromProjectId?: number
  materials: MaterialResponse[]
  products: ProductListResponse[]
  company: CompanyResponse | null
}

// Orçamento novo: validade = hoje + validade padrão; pagamento e entrega = condições padrão da empresa
function newQuoteTerms(company: CompanyResponse | null) {
  return {
    validUntil: company?.defaultValidityDays ? format(addDays(new Date(), company.defaultValidityDays), "yyyy-MM-dd") : "",
    paymentTerms: company?.paymentTerms ?? "",
    deliveryTerms: company?.deliveryTerms ?? "",
  }
}

function QuoteFormFields({ quote, customers, projects, fromProjectId, materials, products, company }: QuoteFormFieldsProps) {
  const router = useRouter()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const [tab, setTab] = useState<QuoteTab>("itens")
  const saveQuote = useSaveQuote()
  // Duplicar abre a cópia em seguida (mantendo o "voltar" para o projeto, se veio dele)
  const duplicateAction = useDuplicateQuoteAction({ openCopy: true, fromProjectId })

  // Projeto de onde a tela foi aberta (orçamento novo nasce nele)
  const fromProject = projects.find((project) => project.id === fromProjectId)
  // "Salvar e voltar" e "Cancelar" levam de volta ao projeto quando a tela foi aberta por ele
  const backHref = fromProjectId ? `/projetos/cadastro?id=${fromProjectId}` : "/orcamentos"

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<QuoteInput>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      // NaN = nenhum cliente/projeto selecionado; o zod transforma isso em "Selecione o cliente"/"Selecione o projeto"
      customerId: quote?.customerId ?? fromProject?.customerId ?? NaN,
      projectId: quote?.projectId ?? fromProject?.id ?? NaN,
      newProjectName: "",
      title: quote?.title ?? "",
      status: quote?.status ?? "draft",
      discount: quote?.discount ?? 0,
      notes: quote?.notes ?? "",
      items: quote?.items ?? [],
      // Edição: as condições salvas no orçamento. Novo: as condições padrão da empresa
      ...(quote
        ? { validUntil: quote.validUntil ?? "", paymentTerms: quote.paymentTerms ?? "", deliveryTerms: quote.deliveryTerms ?? "" }
        : newQuoteTerms(company)),
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: "items" })

  // Os projetos do cliente escolhido. Cliente sem projetos já começa com "Novo projeto"
  const customerId = useWatch({ control, name: "customerId" })
  const projectId = useWatch({ control, name: "projectId" })
  const customerProjects = projects.filter((project) => project.customerId === customerId)
  const savedProjectId = quote?.projectId

  // Re-renderiza quando itens ou desconto mudam, para o resumo acompanhar a digitação
  const items = useWatch({ control, name: "items" })
  const discount = useWatch({ control, name: "discount" })

  // Campo vazio vira NaN com valueAsNumber; no resumo tratamos como 0
  const toNumber = (value: number) => (Number.isFinite(value) ? value : 0)
  const subtotal = calculateItemsTotal(
    (items ?? []).map((item) => ({ quantity: toNumber(item.quantity), unitPrice: toNumber(item.unitPrice) }))
  )
  const total = calculateQuoteTotal(subtotal, toNumber(discount))

  // "stay": continua na página; "back": volta para a listagem
  function onSubmit(values: QuoteInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    saveQuote.mutate(
      { id: quote?.id, values },
      {
        onSuccess: (saved) => {
          toast.success(quote ? "Orçamento atualizado" : "Orçamento cadastrado")
          if (saveIntent === "back") router.push(backHref)
          // Orçamento novo: a página vira a edição do orçamento criado (salvar de novo atualiza, não duplica)
          else if (!quote) router.replace(`/orcamentos/cadastro?id=${saved.id}${fromProjectId ? `&projeto=${fromProjectId}` : ""}`)
          // Edição: o form passa a considerar o que foi salvo como "sem alterações".
          // Se um projeto novo foi criado, o form passa a apontar para ele (senão salvar de novo criaria outro)
          else reset({ ...values, projectId: saved.projectId, newProjectName: "" })
        },
        onError: (error) => {
          // Se a API recusou algum campo (400), mostra o erro embaixo do campo
          if (error instanceof ApiError && error.fieldErrors) {
            for (const [field, messages] of Object.entries(error.fieldErrors)) {
              if (messages?.[0]) setError(field as keyof QuoteInput, { message: messages[0] })
            }
          }
        },
      }
    )
  }

  // Um erro numa aba fechada ficaria invisível: se a aba aberta não tem erro, abre a primeira que tem
  function showTabWithError(formErrors: FieldErrors<QuoteInput>) {
    if (tabHasError(tab, formErrors)) return
    const tabWithError = TABS.find((item) => tabHasError(item.value, formErrors))
    if (tabWithError) setTab(tabWithError.value)
  }
  const submit = (saveIntent: SaveIntent) => handleSubmit((values) => onSubmit(values, saveIntent), showTabWithError)

  const itemsError = errors.items?.message ?? errors.items?.root?.message

  return (
    <form noValidate onSubmit={submit("stay")} className="grid items-start gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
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

        {/* Itens é o trabalho principal; condições e histórico ficam em abas ao lado */}
        <Tabs value={tab} onValueChange={(value) => setTab(value as QuoteTab)}>
          <TabsList>
            <TabsTrigger value="itens">
              Itens
              <span className="rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{fields.length}</span>
              {tabHasError("itens", errors) && (
                <>
                  <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
                  <span className="sr-only">(contém erros)</span>
                </>
              )}
            </TabsTrigger>
            <TabsTrigger value="condicoes">
              Condições e observações
              {tabHasError("condicoes", errors) && (
                <>
                  <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
                  <span className="sr-only">(contém erros)</span>
                </>
              )}
            </TabsTrigger>
            {quote && <TabsTrigger value="historico">Histórico</TabsTrigger>}
          </TabsList>

          {/* forceMount: as abas ficam montadas (só escondidas), então campos e validação seguem funcionando */}
          <TabsContent value="itens" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
            <FormSection
              title="Itens"
              description="Os valores ficam congelados no orçamento: mudar o preço de um material depois não altera este orçamento."
              grid={false}
            >
              <QuoteItemPicker materials={materials} products={products} onAdd={append} />

              {fields.length === 0 ? (
                <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
                  Nenhum item adicionado.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-56">Descrição</TableHead>
                        <TableHead className="w-36">Quantidade</TableHead>
                        <TableHead className="w-32">Valor unit. (R$)</TableHead>
                        <TableHead className="text-right">Subtotal</TableHead>
                        <TableHead className="w-12" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.map((field, index) => {
                        const item = items?.[index]
                        const itemErrors = errors.items?.[index]
                        const unit = MEASUREMENT_UNIT_SHORT[field.measurementUnit]

                        return (
                          // field.id é a chave estável gerada pelo useFieldArray (não usar o index como key)
                          <TableRow key={field.id} className="align-top">
                            <TableCell>
                              <Input
                                aria-label="Descrição"
                                className="h-9"
                                {...register(`items.${index}.description`)}
                              />
                              <p className="mt-1 text-xs text-muted-foreground">
                                {field.type === "PRODUCT" ? "Produto" : "Material"}
                              </p>
                              {itemErrors?.description && (
                                <p className="text-xs text-destructive">{itemErrors.description.message}</p>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  step="any"
                                  min="0"
                                  aria-label="Quantidade"
                                  className="h-9 w-20"
                                  {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                                />
                                <span className="text-sm text-muted-foreground">{unit}</span>
                              </div>
                              {itemErrors?.quantity && (
                                <p className="mt-1 text-xs text-destructive">{itemErrors.quantity.message}</p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                aria-label="Valor unitário"
                                className="h-9 w-28"
                                {...register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                              />
                              {itemErrors?.unitPrice && (
                                <p className="mt-1 text-xs text-destructive">{itemErrors.unitPrice.message}</p>
                              )}
                            </TableCell>
                            <TableCell className="pt-4 text-right font-medium">
                              {formatCurrency(toNumber(item?.quantity ?? 0) * toNumber(item?.unitPrice ?? 0))}
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Remover"
                                className="cursor-pointer text-destructive hover:text-destructive"
                                onClick={() => remove(index)}
                              >
                                <Trash2 />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}

              {itemsError && <p className="text-sm text-destructive">{itemsError}</p>}
            </FormSection>
          </TabsContent>

          <TabsContent value="condicoes" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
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
          </TabsContent>

          {quote && (
            <TabsContent value="historico" forceMount className={KEEP_MOUNTED_TAB_CLASS}>
              <QuoteHistory history={quote.history} />
            </TabsContent>
          )}
        </Tabs>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <section className="space-y-3 rounded-lg border border-border bg-card p-5">
          <h2 className="font-semibold">Resumo</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatCurrency(subtotal)}</dd>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-4">
                <dt>
                  <label htmlFor="discount" className="text-muted-foreground">
                    Desconto (R$)
                  </label>
                </dt>
                <dd>
                  <Input
                    id="discount"
                    type="number"
                    step="0.01"
                    min="0"
                    className="h-9 w-32 text-right"
                    {...register("discount", { valueAsNumber: true })}
                  />
                </dd>
              </div>
              {errors.discount && <p className="text-right text-xs text-destructive">{errors.discount.message}</p>}
            </div>
            <div className="flex items-baseline justify-between border-t border-border pt-3">
              <dt className="font-medium">Total</dt>
              <dd className="text-2xl font-bold text-primary">{formatCurrency(total)}</dd>
            </div>
          </dl>
        </section>

        {saveQuote.error && <p className="text-sm text-destructive">{saveQuote.error.message}</p>}

        <FormActions
          pending={saveQuote.isPending}
          intent={intent}
          onSaveAndBack={submit("back")}
          cancelHref={backHref}
          layout="stacked"
        />

        {/* Exportar só existe para orçamento já salvo: os arquivos são gerados pela API a partir do banco */}
        {quote && (
          <section className="space-y-3 rounded-lg border border-border bg-card p-5">
            <h2 className="font-semibold">Exportar</h2>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" asChild>
                {/* Links comuns: o navegador abre o PDF (inline) e baixa o CSV (attachment) */}
                <a href={`/api/quotes/${quote.id}/pdf`} target="_blank" rel="noopener">
                  <FileText />
                  PDF
                </a>
              </Button>
              <Button variant="outline" className="flex-1" asChild>
                <a href={`/api/quotes/${quote.id}/csv`}>
                  <FileSpreadsheet />
                  CSV
                </a>
              </Button>
            </div>
            {isDirty && (
              <p className="text-xs text-muted-foreground">
                Há alterações não salvas. A exportação usa a última versão salva.
              </p>
            )}
          </section>
        )}

        {/* Cópia para uma nova versão (ex.: outro acabamento); o original não muda */}
        {quote && (
          <Button
            type="button"
            variant="outline"
            className="w-full cursor-pointer"
            disabled={duplicateAction.isPending}
            onClick={() => {
              if (isDirty && !confirm("Há alterações não salvas. A cópia usa a última versão salva. Duplicar mesmo assim?")) return
              duplicateAction.duplicate(quote.id)
            }}
          >
            <Copy />
            {duplicateAction.isPending ? "Duplicando…" : "Duplicar orçamento"}
          </Button>
        )}
      </aside>
    </form>
  )
}

type QuoteItemPickerProps = {
  materials: MaterialResponse[]
  products: ProductListResponse[]
  onAdd: (item: QuoteItemInput) => void
}

// Tipo + item + quantidade + botão. Estado local: só vira dado do form ao clicar em Adicionar
function QuoteItemPicker({ materials, products, onAdd }: QuoteItemPickerProps) {
  const [type, setType] = useState<QuoteItemInput["type"]>("PRODUCT")
  const [selectedId, setSelectedId] = useState("")
  const [quantity, setQuantity] = useState("1")

  const options = useMemo(
    () =>
      type === "PRODUCT"
        ? products.map((product) => ({
            value: String(product.id),
            label: product.name,
            description: `${formatCurrency(product.price)}/un`,
          }))
        : materials.map((material) => ({
            value: String(material.id),
            label: material.name,
            description: `${formatCurrency(material.unitPrice)}/${MEASUREMENT_UNIT_SHORT[material.measurementUnit]}`,
          })),
    [type, materials, products]
  )

  const parsedQuantity = Number(quantity.replace(",", "."))
  const canAdd = selectedId !== "" && parsedQuantity > 0

  // Monta o item com a cópia dos dados atuais do material/produto
  function handleAdd() {
    if (!canAdd) return
    const id = Number(selectedId)

    if (type === "PRODUCT") {
      const product = products.find((p) => p.id === id)!
      onAdd({
        type,
        productId: id,
        materialId: null,
        description: product.name,
        measurementUnit: "UN",
        quantity: parsedQuantity,
        unitPrice: product.price,
      })
    } else {
      const material = materials.find((m) => m.id === id)!
      onAdd({
        type,
        materialId: id,
        productId: null,
        description: material.name,
        measurementUnit: material.measurementUnit,
        quantity: parsedQuantity,
        unitPrice: material.unitPrice,
      })
    }

    setSelectedId("")
    setQuantity("1")
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Select
        aria-label="Tipo de item"
        options={[
          { value: "PRODUCT", label: "Produto" },
          { value: "MATERIAL", label: "Material" },
        ]}
        value={type}
        onChange={(value) => {
          setType(value as QuoteItemInput["type"])
          setSelectedId("")
        }}
        className="sm:w-36"
      />

      <Select
        aria-label="Item"
        options={options}
        value={selectedId}
        onChange={setSelectedId}
        placeholder={options.length ? `Buscar ${type === "PRODUCT" ? "produto" : "material"}…` : "Nenhum cadastrado"}
        searchable
        className="sm:flex-1"
      />

      <div className="flex items-center gap-2">
        <Input
          type="number"
          step="any"
          min="0"
          aria-label="Quantidade"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          // Enter aqui adiciona o item, não envia o formulário inteiro
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              handleAdd()
            }
          }}
          className="w-20"
        />
        <Button type="button" variant="outline" className="cursor-pointer" disabled={!canAdd} onClick={handleAdd}>
          <Plus />
          Adicionar
        </Button>
      </div>
    </div>
  )
}
