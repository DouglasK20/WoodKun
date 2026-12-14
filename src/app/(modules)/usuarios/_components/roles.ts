import { ROLES, ROLE_DESCRIPTION, ROLE_LABEL, type Role } from "@/utils/permissions"

// Opções de papel com a descrição do que cada um pode fazer
export const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: ROLE_LABEL[role], description: ROLE_DESCRIPTION[role] }))

// Papel salvo no usuário (texto do Better Auth) → um dos nossos papéis, ou undefined se for desconhecido
export function findRole(value: string | null | undefined): Role | undefined {
  return ROLES.find((role) => role === value)
}

// Nome do papel para exibir ("Administrador"); papel desconhecido aparece como veio, e sem papel, "—"
export function roleLabel(value: string | null | undefined) {
  const role = findRole(value)
  return role ? ROLE_LABEL[role] : (value ?? "—")
}
