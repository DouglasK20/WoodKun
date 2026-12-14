// Aviso para quem abre direto o endereço de uma tela que não pode usar
export function NoPermission({ message = "Você não tem permissão para acessar esta tela." }: { message?: string }) {
  return (
    <p className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">{message}</p>
  )
}
