import path from "node:path"
import { defineConfig } from "vitest/config"

// Datas formatadas dependem do fuso: os testes rodam sempre no horário de Brasília, como os usuários
process.env.TZ = "America/Sao_Paulo"

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    // Testes unitários: `__tests__/<arquivo>.test.ts` dentro de cada módulo. Os e2e (`.e2e.ts`) são do Playwright
    include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
    environment: "node",
  },
})
