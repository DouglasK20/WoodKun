"use client"

import { useCurrentUser } from "@/components/providers/UserProvider"
import type { UserListItem } from "@/hooks/queries/useUsers"

// Nome do usuário, com "(você)" na linha de quem está logado
export function UserNameCell({ user }: { user: UserListItem }) {
  const isSelf = useCurrentUser().id === user.id
  return (
    <span>
      {user.name}
      {isSelf && <span className="ml-2 text-xs text-muted-foreground">(você)</span>}
    </span>
  )
}
