import type { LucideIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/shadcn/button"

import { ROW_ACTION_ICON_CLASS } from "./rowActionStyles"

// Ação da linha que navega (editar, abrir PDF…)
type RowActionLinkProps = {
  href: string
  title: string
  icon: LucideIcon
  // true: abre em outra aba (ex.: PDF gerado pela API)
  external?: boolean
}

export function RowActionLink({ href, title, icon: Icon, external }: RowActionLinkProps) {
  return (
    <Button variant="ghost" size="icon" asChild title={title} className={ROW_ACTION_ICON_CLASS}>
      {external ? (
        <a href={href} target="_blank" rel="noopener" aria-label={title}>
          <Icon />
        </a>
      ) : (
        <Link href={href} aria-label={title}>
          <Icon />
        </Link>
      )}
    </Button>
  )
}

