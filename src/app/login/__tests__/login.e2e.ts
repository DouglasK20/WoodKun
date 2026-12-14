import { expect, test } from "@playwright/test"

import { E2E_ADMIN } from "@e2e/env"

// Estes testes começam deslogados (sem a sessão salva pelo setup)
test.use({ storageState: { cookies: [], origins: [] } })

test("redireciona para o login quem não está logado", async ({ page }) => {
  await page.goto("/orcamentos")
  await expect(page).toHaveURL(/\/login$/)
})

test("não aceita ?next= para outro site", async ({ page }) => {
  await page.goto("/login?next=//exemplo.com")
  await page.getByLabel("E-mail").fill(E2E_ADMIN.email)
  await page.getByLabel("Senha", { exact: true }).fill(E2E_ADMIN.password)
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page).toHaveURL("/")
})

test("mostra erro com senha errada", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("E-mail").fill(E2E_ADMIN.email)
  await page.getByLabel("Senha", { exact: true }).fill("senha-errada")
  await page.getByRole("button", { name: "Entrar" }).click()
  // getByText: o Next também tem um role="alert" (anúncio de troca de rota)
  await expect(page.getByText("E-mail ou senha incorretos")).toBeVisible()
})

// ?next= é usado quando a sessão vence com uma tela aberta (QueryProvider)
test("entra e vai para a página do ?next=", async ({ page }) => {
  await page.goto("/login?next=/clientes")
  await page.getByLabel("E-mail").fill(E2E_ADMIN.email)
  await page.getByLabel("Senha", { exact: true }).fill(E2E_ADMIN.password)
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page).toHaveURL(/\/clientes$/)
})
