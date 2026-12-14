"use client"

import { Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { RowActionButton, RowActionLink, RowActions } from "@/components/data_table/_components/RowActions"
import { useCan } from "@/components/providers/UserProvider"
import { useDeleteCustomer, type CustomerResponse } from "@/hooks/queries/useCustomers"

// Editar / excluir na linha da tabela de clientes
export function CustomerActions({ customer }: { customer: CustomerResponse }) {
  const deleteCustomer = useDeleteCustomer()
  // Sem permissão de escrita, a linha não mostra editar/excluir (a API também recusaria)
  const canEdit = useCan({ customers: ["write"] })

  function handleDelete() {
    if (!confirm(`Excluir o cliente "${customer.name}"?`)) return

    deleteCustomer.mutate(customer.id, {
      onSuccess: () => toast.success("Cliente excluído"),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <RowActions>
      {canEdit && (
        <>
          <RowActionLink href={`/clientes/cadastro?id=${customer.id}`} title="Editar" icon={Pencil} />
          <RowActionButton title="Excluir" icon={Trash2} destructive disabled={deleteCustomer.isPending} onClick={handleDelete} />
        </>
      )}
    </RowActions>
  )
}
