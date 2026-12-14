import type { FieldValues, Path, UseFormSetError } from "react-hook-form"

import { ApiError } from "@/utils/apiClient"

// Schema zod de objeto (z.object): os fieldErrors da API usam os mesmos nomes dos campos
type ObjectSchema = { shape: object }

// O campo existe no schema do formulário?
function isFormField<T extends FieldValues>(schema: ObjectSchema, field: string): field is Path<T> {
  return field in schema.shape
}

// Se a API recusou algum campo (400 com fieldErrors), mostra o erro embaixo do campo.
// Devolve os campos marcados (ex.: para abrir a aba onde está o primeiro erro)
export function setApiFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  schema: ObjectSchema,
  error: unknown
): Path<T>[] {
  if (!(error instanceof ApiError) || !error.fieldErrors) return []
  const fields: Path<T>[] = []
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    if (!messages?.[0] || !isFormField<T>(schema, field)) continue
    setError(field, { message: messages[0] })
    fields.push(field)
  }
  return fields
}
