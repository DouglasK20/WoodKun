"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { Field } from "@/components/form/Field"
import { FormActions, type SaveIntent } from "@/components/form/FormActions"
import { FormSection } from "@/components/form/FormSection"
import { PasswordInput } from "@/components/form/PasswordInput"
import { Select } from "@/components/form/Select"
import { Input } from "@/components/shadcn/input"
import { useCreateUser } from "@/hooks/queries/useUsers"
import { newUserSchema, type NewUserInput } from "@/schemas/user"

import { ROLE_OPTIONS } from "./roles"

// Cadastro de usuário: dados, papel e senha inicial
export function NewUserForm() {
  const router = useRouter()
  const createUser = useCreateUser()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NewUserInput>({
    resolver: zodResolver(newUserSchema),
    defaultValues: { name: "", email: "", role: "sales", password: "" },
  })

  // "stay": continua na página (vira a edição do usuário criado); "back": volta para a listagem
  function onSubmit(values: NewUserInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    createUser.mutate(values, {
      onSuccess: (created) => {
        toast.success(`Usuário ${values.name} criado`)
        if (saveIntent === "back") router.push("/usuarios")
        // A página vira a edição do usuário criado (salvar de novo atualiza, não cria outro)
        else router.replace(`/usuarios/cadastro?id=${created.user.id}`)
      },
    })
  }

  return (
    <form noValidate onSubmit={handleSubmit((values) => onSubmit(values, "stay"))} className="max-w-2xl space-y-6">
      <FormSection title="Dados do usuário">
        <Field label="Nome" htmlFor="name" error={errors.name?.message} className="sm:col-span-3">
          <Input id="name" {...register("name")} />
        </Field>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message} className="sm:col-span-3">
          <Input id="email" type="email" autoComplete="off" {...register("email")} />
        </Field>
        <Field label="Papel" htmlFor="role" error={errors.role?.message} className="sm:col-span-6">
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select id="role" options={ROLE_OPTIONS} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
            )}
          />
        </Field>
        <Field label="Senha inicial" htmlFor="password" error={errors.password?.message} className="sm:col-span-3">
          <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
        </Field>
        <p className="self-end pb-2 text-xs text-muted-foreground sm:col-span-3">
          Mínimo de 8 caracteres. Passe a senha para a pessoa por um canal seguro.
        </p>
      </FormSection>

      {createUser.error && <p className="text-sm text-destructive">{createUser.error.message}</p>}

      <FormActions
        pending={createUser.isPending}
        intent={intent}
        onSaveAndBack={handleSubmit((values) => onSubmit(values, "back"))}
        cancelHref="/usuarios"
      />
    </form>
  )
}
