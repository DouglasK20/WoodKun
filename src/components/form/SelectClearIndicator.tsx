import { X } from "lucide-react"
import type { ClearIndicatorProps } from "react-select"

import type { SelectOption } from "./useSelectSharedProps"

// "x" que limpa a seleção do Select/MultiSelect
export function SelectClearIndicator({ innerProps }: ClearIndicatorProps<SelectOption, boolean>) {
  return (
    <div {...innerProps} className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground">
      <X className="size-3.5" />
    </div>
  )
}
