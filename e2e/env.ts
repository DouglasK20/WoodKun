import "dotenv/config"

// Caminho relativo: este arquivo também é carregado pelo playwright.config.ts
import { requireEnv } from "../src/utils/ensure"

export const E2E_PORT = 3100
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`

// Mesmo servidor MySQL do .env, mas o banco `woodkun_e2e`: os testes nunca tocam nos dados de desenvolvimento.
// E2E_DATABASE_URL substitui tudo (ex.: no CI)
export function e2eDatabaseUrl() {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL
  const url = new URL(requireEnv("DATABASE_URL"))
  url.pathname = "/woodkun_e2e"
  return url.toString()
}

// Usuário administrador criado pelo setup em todo banco e2e
export const E2E_ADMIN = {
  name: "Admin E2E",
  email: "admin-e2e@woodkun.test",
  password: "AdminE2E123",
}
