// Ponto vermelho na aba que tem campo com erro (mesmo padrão de Configurações)
export function TabErrorDot() {
  return (
    <>
      <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
      <span className="sr-only">(contém erros)</span>
    </>
  )
}
