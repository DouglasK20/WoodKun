import { expect, test } from "@playwright/test"

import { createCustomer, createMaterial, createQuote } from "@e2e/api"

test("status e totais do projeto ignoram versões substituídas", async ({ page }) => {
  const customer = await createCustomer(page.request, { name: "Cliente E2E Projeto" })
  const material = await createMaterial(page.request, { name: "Material E2E Projeto", unitPrice: 1000 })
  const first = await createQuote(page.request, {
    customerId: customer.id,
    newProjectName: "Casa E2E Projeto",
    title: "Sala",
    status: "approved",
    material,
  })
  const projectId = first.projectId
  await createQuote(page.request, { customerId: customer.id, projectId, title: "Quarto v1", status: "superseded", material, quantity: 5 })
  await createQuote(page.request, { customerId: customer.id, projectId, title: "Quarto v2", status: "sent", material, quantity: 3 })

  await page.goto(`/projetos/cadastro?id=${projectId}`)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Casa E2E Projeto")
  await expect(page.getByText("Fechado parcial").first()).toBeVisible()

  // Resumo: 1 de 2 ambientes aprovados, orçado = 1.000 + 3.000 (sem a versão substituída)
  const summary = page.getByRole("complementary")
  await expect(summary).toContainText("1 de 2")
  await expect(summary).toContainText("R$ 4.000,00")

  // Proposta: a versão substituída começa desmarcada
  await expect(page.getByRole("checkbox", { name: "Incluir Quarto v1 na proposta" })).not.toBeChecked()
  await expect(page.getByRole("checkbox", { name: "Incluir Quarto v2 na proposta" })).toBeChecked()
  await expect(page.locator("tfoot")).toContainText("Total da proposta (2 de 3 ambientes)")
})
