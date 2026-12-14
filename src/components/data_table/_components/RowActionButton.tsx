import type { LucideIcon } from "lucide-react"

import { Button } from "@/components/shadcn/button"
import { cn } from "@/utils/cn"

import { ROW_ACTION_ICON_CLASS } from "./rowActionStyles"

// Ação da linha que executa algo (excluir, duplicar…)
type RowActionButtonProps = {
  title: string
  icon: LucideIcon
  onClick: () => void
  disabled?: boolean
  // true: ação destrutiva (excluir) fica vermelha no hover
  destructive?: boolean
}

export function RowActionButton({ title, icon: Icon, onClick, disabled, destructive }: RowActionButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(ROW_ACTION_ICON_CLASS, destructive && "hover:bg-destructive/10 hover:text-destructive")}
    >
      <Icon />
    </Button>
  )
}
