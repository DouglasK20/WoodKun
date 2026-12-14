"use client"

import { createContext, useContext } from "react"

import { hasPermission, type Permission } from "@/utils/permissions"

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: string | null
}

export const UserContext = createContext<CurrentUser | null>(null)

export function useCurrentUser() {
  const user = useContext(UserContext)
  if (!user) throw new Error("useCurrentUser precisa estar dentro de <UserProvider>")
  return user
}

// Para esconder botões: const canEdit = useCan({ materials: ["write"] })
// (só esconde na tela; quem garante a regra de verdade é a API, com withAuth)
export function useCan(permission: Permission) {
  return hasPermission(useCurrentUser().role, permission)
}
