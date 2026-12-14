"use client"

import { UserContext, type CurrentUser } from "./userContext"

// O layout (servidor) já sabe quem está logado: passa para cá e as telas leem sem precisar buscar de novo
export function UserProvider({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>
}

// Hooks e componentes de permissão ficam em arquivos próprios; continuam importáveis daqui
export { Can } from "./Can"
export { NoPermission } from "./NoPermission"
export { useCan, useCurrentUser, type CurrentUser } from "./userContext"
