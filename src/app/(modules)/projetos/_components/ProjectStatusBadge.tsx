import { PROJECT_STATUS_LABEL, type ProjectStatus } from "@/db/constants"
import { cn } from "@/utils/cn"

const STATUS_CLASSES: Record<ProjectStatus, string> = {
  empty: "bg-muted text-muted-foreground",
  negotiating: "bg-info/10 text-info",
  partial: "bg-primary/10 text-primary",
  closed: "bg-success/10 text-success",
  lost: "bg-destructive/10 text-destructive",
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", STATUS_CLASSES[status])}>
      {PROJECT_STATUS_LABEL[status]}
    </span>
  )
}
