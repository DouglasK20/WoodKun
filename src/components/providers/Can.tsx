"use client"

import type { Permission } from "@/utils/permissions"

import { useCan } from "./userContext"

type CanProps = {
  permission: Permission
  // O que mostrar sem permissão (padrão: nada)
  fallback?: React.ReactNode
  children: React.ReactNode
}

// Versão em componente do useCan, para usar dentro de server components: <Can permission={...}>…</Can>
export function Can({ permission, fallback = null, children }: CanProps) {
  return useCan(permission) ? children : fallback
}
