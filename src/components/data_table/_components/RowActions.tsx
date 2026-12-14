// Ações de uma linha da tabela (editar, excluir…): ícones discretos em cinza, que ganham cor no hover.
// -mr-1.5 compensa o espaço interno do último botão, alinhando o ícone com a borda direita da coluna
export function RowActions({ children }: { children: React.ReactNode }) {
  return <div className="-mr-1.5 flex items-center justify-end gap-0.5">{children}</div>
}

// Cada ação fica no próprio arquivo; continuam importáveis daqui
export { RowActionButton } from "./RowActionButton"
export { RowActionLink } from "./RowActionLink"
