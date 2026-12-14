"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { Field } from "@/components/form/Field"
import { FormActions, type SaveIntent } from "@/components/form/FormActions"
import { FormSection } from "@/components/form/FormSection"
import { ImageUpload } from "@/components/form/ImageUpload"
import { setApiFieldErrors } from "@/components/form/setApiFieldErrors"
import { Input } from "@/components/shadcn/input"
import { Textarea } from "@/components/shadcn/textarea"
import type { MaterialResponse } from "@/hooks/queries/useMaterials"
import { useSaveProduct, type ProductResponse } from "@/hooks/queries/useProducts"
import { productSchema, type ProductInput } from "@/schemas/product"
import { calculateItemsTotal, calculatePrice } from "@/utils/pricing"

import { MaterialPicker } from "./MaterialPicker"
import { ProductMaterialsTable } from "./ProductMaterialsTable"
import { ProductPriceSummary } from "./ProductPriceSummary"
import { toNumber } from "./toNumber"

type ProductFormFieldsProps = {
  product?: ProductResponse
  materials: MaterialResponse[]
}

export function ProductFormFields({ product, materials }: ProductFormFieldsProps) {
  const router = useRouter()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const saveProduct = useSaveProduct()

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      profitMargin: product?.profitMargin ?? 0,
      imageUrl: product?.imageUrl ?? "",
      // No form guardamos só o que é salvo; nome e preço vêm da lista de materiais
      materials: product?.materials.map(({ materialId, quantity }) => ({ materialId, quantity })) ?? [],
    },
  })

  // useFieldArray: gerencia uma lista dentro do form (adicionar, remover, uma chave estável por linha)
  const { fields, append, remove } = useFieldArray({ control, name: "materials" })

  // useWatch: re-renderiza quando esses valores mudam, para o resumo de preço acompanhar a digitação
  const items = useWatch({ control, name: "materials" })
  const profitMargin = useWatch({ control, name: "profitMargin" })

  const materialsById = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials])

  const cost = calculateItemsTotal(
    (items ?? []).map((item) => ({
      quantity: toNumber(item.quantity),
      unitPrice: materialsById.get(item.materialId)?.unitPrice ?? 0,
    }))
  )
  const price = calculatePrice(cost, toNumber(profitMargin))

  // "stay": continua na página; "back": volta para a listagem
  function onSubmit(values: ProductInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    saveProduct.mutate(
      { id: product?.id, values },
      {
        onSuccess: (saved) => {
          toast.success(product ? "Produto atualizado" : "Produto cadastrado")
          if (saveIntent === "back") router.push("/produtos")
          // Cadastro novo: a página vira a edição do registro criado (salvar de novo atualiza, não duplica)
          else if (!product) router.replace(`/produtos/cadastro?id=${saved.id}`)
          // Edição: o form passa a considerar o que foi salvo como "sem alterações"
          else reset(values)
        },
        // Se a API recusou algum campo (400), mostra o erro embaixo do campo
        onError: (error) => setApiFieldErrors(setError, productSchema, error),
      }
    )
  }

  const materialsError = errors.materials?.message ?? errors.materials?.root?.message

  return (
    <form noValidate onSubmit={handleSubmit((values) => onSubmit(values, "stay"))} className="grid items-start gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <FormSection title="Dados do produto">
          <Field label="Nome" htmlFor="name" error={errors.name?.message} className="sm:col-span-4">
            <Input id="name" placeholder="Ex.: Escrivaninha 1,20m" {...register("name")} />
          </Field>

          <Field label="Margem de lucro (%)" htmlFor="profitMargin" error={errors.profitMargin?.message} className="sm:col-span-2">
            <Input
              id="profitMargin"
              type="number"
              step="0.01"
              min="0"
              {...register("profitMargin", { valueAsNumber: true })}
            />
          </Field>

          <Field label="Descrição" htmlFor="description" error={errors.description?.message} className="sm:col-span-6">
            <Textarea id="description" rows={2} placeholder="Medidas, acabamento, detalhes…" {...register("description")} />
          </Field>

          <Field label="Imagem" htmlFor="imageUrl" error={errors.imageUrl?.message} className="sm:col-span-6">
            {/* Controller: liga ao form um componente que não é <input> nativo (não funciona com register) */}
            <Controller
              control={control}
              name="imageUrl"
              render={({ field }) => <ImageUpload id="imageUrl" value={field.value} onChange={field.onChange} />}
            />
          </Field>
        </FormSection>

        <FormSection title="Materiais" description="Quantidade na unidade de cada material (un, m ou m²)." grid={false}>
          <MaterialPicker
            materials={materials.filter((material) => !items?.some((item) => item.materialId === material.id))}
            onAdd={(materialId, quantity) => append({ materialId, quantity })}
          />

          <ProductMaterialsTable
            fields={fields}
            items={items}
            materialsById={materialsById}
            register={register}
            errors={errors}
            remove={remove}
          />

          {materialsError && <p className="text-sm text-destructive">{materialsError}</p>}
        </FormSection>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <ProductPriceSummary cost={cost} profitMargin={toNumber(profitMargin)} price={price} />

        {saveProduct.error && <p className="text-sm text-destructive">{saveProduct.error.message}</p>}

        <FormActions
          pending={saveProduct.isPending}
          intent={intent}
          onSaveAndBack={handleSubmit((values) => onSubmit(values, "back"))}
          cancelHref="/produtos"
          layout="stacked"
        />
      </aside>
    </form>
  )
}
