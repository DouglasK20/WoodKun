import { z } from "zod"

import { addressFields, optionalText } from "./common"

// Usado no formulário (client) e na API (server)
export const projectSchema = z.object({
  customerId: z.number({ error: "Selecione o cliente" }).int().positive("Selecione o cliente"),
  name: z.string().trim().min(1, "Informe o nome do projeto").max(255, "Máximo de 255 caracteres"),
  ...addressFields,
  notes: optionalText(2000),
})

export type ProjectInput = z.infer<typeof projectSchema>
