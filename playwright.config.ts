import { defineConfig, devices } from "@playwright/test"

import { E2E_BASE_URL, E2E_PORT, e2eDatabaseUrl } from "./e2e/env"

// Testes e2e: `__tests__/<arquivo>.e2e.ts` dentro de cada módulo (mesma pasta dos unitários).
// Rodam num ambiente separado do de desenvolvimento: banco `woodkun_e2e` (zerado a cada execução),
// servidor próprio na porta 3100 com a pasta de build `.next-e2e` e uploads em `storage/uploads-e2e`
export default defineConfig({
  // Os testes compartilham o mesmo banco: um de cada vez, na ordem
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // No CI: anotações no GitHub + relatório HTML (enviado como artefato quando falha)
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  outputDir: "test-results",

  // No CI o `next dev` compila cada página na primeira visita (vários segundos numa máquina do GitHub):
  // as verificações esperam mais por lá
  expect: { timeout: process.env.CI ? 20_000 : 5_000 },

  use: {
    baseURL: E2E_BASE_URL,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    // Prepara o banco e faz o login uma vez (e2e/global.setup.ts)
    { name: "setup", testDir: "e2e", testMatch: "global.setup.ts" },
    {
      name: "chromium",
      testDir: "src",
      testMatch: "**/__tests__/**/*.e2e.ts",
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, storageState: "e2e/.auth/admin.json" },
    },
  ],

  webServer: {
    command: `npx next dev --turbopack --port ${E2E_PORT}`,
    // Rota do Better Auth que não consulta o banco (ele só é criado/zerado depois, no setup)
    url: `${E2E_BASE_URL}/api/auth/ok`,
    // Reaproveita o servidor e2e se ele já estiver de pé (rodar os testes de novo fica rápido)
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      DATABASE_URL: e2eDatabaseUrl(),
      BETTER_AUTH_URL: E2E_BASE_URL,
      NEXT_DIST_DIR: ".next-e2e",
      UPLOAD_DIR: "storage/uploads-e2e",
    },
  },
})
