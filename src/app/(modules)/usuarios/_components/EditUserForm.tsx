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
import { useCurrentUser } from "@/components/providers/UserProvider"
import { useUpdateUser, type UserListItem } from "@/hooks/queries/useUsers"
import { editUserSchema, type EditUserInput } from "@/schemas/user"

import { findRole, ROLE_OPTIONS, roleLabel } from "./roles"

// Edição de usuário: papel e, opcionalmente, nova senha
export function EditUserForm({ user, adminCount }: { user: UserListItem; adminCount: number }) {
  const router = useRouter()
  const updateUser = useUpdateUser()
  const [intent, setIntent] = useState<SaveIntent>("stay")
  const isSelf = useCurrentUser().id === user.id

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<EditUserInput>({
    resolver: zodResolver(editUserSchema),
    defaultValues: { role: findRole(user.role) ?? "sales", password: "" },
  })

  // "stay": continua na página; "back": volta para a listagem
  function onSubmit(values: EditUserInput, saveIntent: SaveIntent) {
    setIntent(saveIntent)
    // Nunca deixar o sistema sem nenhum administrador ativo
    if (user.role === "admin" && values.role !== "admin" && adminCount <= 1) {
      setError("role", { message: "Este é o único administrador. Crie outro administrador antes de mudar o papel." })
      return
    }
    updateUser.mutate(
      { userId: user.id, ...values },
      {
        onSuccess: () => {
          toast.success(values.password ? "Papel e senha atualizados" : "Usuário atualizado")
          if (saveIntent === "back") router.push("/usuarios")
          // Continua na página: limpa a senha digitada e considera o resto como "sem alterações"
          else reset({ role: values.role, password: "" })
        },
      }
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit((values) => onSubmit(values, "stay"))} className="max-w-2xl space-y-6">
      <FormSection title={user.name} description={user.email}>
        <Field label="Papel" htmlFor="role" error={errors.role?.message} className="sm:col-span-6">
          {/* Mudar o próprio papel poderia tirar o seu acesso a esta tela. Não usamos disabled: o react-hook-form
              não envia campos desabilitados, e o papel chegaria vazio. Sem o select, vale o defaultValues */}
          {isSelf ? (
            <p className="text-sm">
              {roleLabel(user.role)}{" "}
              <span className="text-xs text-muted-foreground">(você não pode alterar o seu próprio papel)</span>
            </p>
          ) : (
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select id="role" options={ROLE_OPTIONS} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
              )}
            />
          )}
        </Field>
        <Field label="Nova senha" htmlFor="password" error={errors.password?.message} className="sm:col-span-3">
          <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
        </Field>
        <p className="self-end pb-2 text-xs text-muted-foreground sm:col-span-3">
          Deixe em branco para manter a senha atual.
        </p>
      </FormSection>

      {updateUser.error && <p className="text-sm text-destructive">{updateUser.error.message}</p>}

      <FormActions
        pending={updateUser.isPending}
        intent={intent}
        onSaveAndBack={handleSubmit((values) => onSubmit(values, "back"))}
        cancelHref="/usuarios"
      />
    </form>
  )
}
