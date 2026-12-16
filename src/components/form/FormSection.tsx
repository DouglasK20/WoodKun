import { cn } from "@/utils/cn"

type FormSectionProps = {
  title: string
  description?: string
  // Botões à direita do título (ex.: "Atualizar preços" nos itens do orçamento)
  actions?: React.ReactNode
  // grid: conteúdo em grid de 6 colunas (cada Field escolhe quantas ocupa com sm:col-span-*)
  grid?: boolean
  className?: string
  children: React.ReactNode
}

// Bloco de formulário com título, usado para separar as partes de formulários grandes
export function FormSection({ title, description, actions, grid = true, className, children }: FormSectionProps) {
  return (
    <section className={cn("space-y-4 rounded-lg border border-border bg-card p-5", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      {grid ? <div className="grid gap-4 sm:grid-cols-6">{children}</div> : children}
    </section>
  )
}
