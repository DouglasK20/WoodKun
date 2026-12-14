"use client"

import { Ban, CircleCheck, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { RowActionButton, RowActionLink, RowActions } from "@/components/data_table/_components/RowActions"
import { useCurrentUser } from "@/components/providers/UserProvider"
import { useRemoveUser, useSetUserBanned, type UserListItem } from "@/hooks/queries/useUsers"

// Editar / bloquear / excluir na linha da tabela de usuários
export function UserActions({ user }: { user: UserListItem }) {
  const currentUser = useCurrentUser()
  const setBanned = useSetUserBanned()
  const removeUser = useRemoveUser()
  // O administrador não pode bloquear nem excluir a si mesmo (ficaria sem acesso)
  const isSelf = user.id === currentUser.id

  function handleToggleBan() {
    const action = user.banned ? "Desbloquear" : "Bloquear"
    if (!confirm(`${action} o usuário "${user.name}"?`)) return
    setBanned.mutate(
      { userId: user.id, banned: !user.banned },
      {
        onSuccess: () => toast.success(user.banned ? `${user.name} desbloqueado` : `${user.name} bloqueado`),
        onError: (error) => toast.error(error.message),
      }
    )
  }

  function handleRemove() {
    if (!confirm(`Excluir o usuário "${user.name}"? Essa ação não pode ser desfeita.`)) return
    removeUser.mutate(user.id, {
      onSuccess: () => toast.success("Usuário excluído"),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <RowActions>
      <RowActionLink href={`/usuarios/cadastro?id=${user.id}`} title="Editar" icon={Pencil} />
      {!isSelf && (
        <>
          <RowActionButton title={user.banned ? "Desbloquear" : "Bloquear"} icon={user.banned ? CircleCheck : Ban} disabled={setBanned.isPending} onClick={handleToggleBan} />
          <RowActionButton title="Excluir" icon={Trash2} destructive disabled={removeUser.isPending} onClick={handleRemove} />
        </>
      )}
    </RowActions>
  )
}
