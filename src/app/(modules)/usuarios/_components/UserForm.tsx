"use client"

import Link from "next/link"

import { Button } from "@/components/shadcn/button"
import { Skeleton } from "@/components/shadcn/skeleton"
import { useUsers } from "@/hooks/queries/useUsers"

import { EditUserForm } from "./EditUserForm"
import { NewUserForm } from "./NewUserForm"

export function UserForm({ userId }: { userId?: string }) {
  const { data: users, isLoading, error } = useUsers()

  if (isLoading) return <Skeleton className="h-72 w-full max-w-2xl" />
  if (error) return <p className="text-sm text-destructive">{error.message}</p>

  if (!userId) return <NewUserForm />

  const user = users?.find((item) => item.id === userId)
  if (!user) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">Usuário não encontrado</p>
        <Button variant="outline" asChild>
          <Link href="/usuarios">Voltar para usuários</Link>
        </Button>
      </div>
    )
  }

  const adminCount = users?.filter((item) => item.role === "admin" && !item.banned).length ?? 0
  return <EditUserForm user={user} adminCount={adminCount} />
}
