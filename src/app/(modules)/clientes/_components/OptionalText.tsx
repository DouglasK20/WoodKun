// Texto opcional da tabela: "—" em cinza quando vazio
export function OptionalText({ value }: { value: string | null }) {
  return value ? <>{value}</> : <span className="text-muted-foreground">—</span>
}
