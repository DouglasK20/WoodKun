import { expect, test } from "@playwright/test"

import { createCustomer, createMaterial, createQuote } from "@e2e/api"

test("duplicar orçamento abre a cópia no mesmo projeto", async ({ page }) => {
  const customer = await createCustomer(page.request, { name: "Cliente E2E Duplicar" })
  const material = await createMaterial(page.request, { name: "Material E2E Duplicar", unitPrice: 250 })
  const quote = await createQuote(page.request, {
    customerId: customer.id,
    newProjectName: "Casa E2E Duplicar",
    title: "Quarto",
    status: "sent",
    material,
    quantity: 2,
  })

  await page.goto(`/orcamentos/cadastro?id=${quote.id}`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Casa E2E Duplicar\s*›\s*Quarto$/)
  await page.getByRole("button", { name: "Duplicar orçamento" }).click()

  // Abre a cópia: outro id, título com "(cópia)", rascunho e o mesmo total
  await expect(page).not.toHaveURL(new RegExp(`id=${quote.id}(&|$)`))
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Quarto (cópia)")

  // As duas versões aparecem no projeto
  await page.goto(`/projetos/cadastro?id=${quote.projectId}`)
  await expect(page.getByRole("row", { name: /Quarto \(cópia\)/ })).toContainText("Rascunho")
  await expect(page.getByRole("row", { name: /Quarto \(cópia\)/ })).toContainText("R$ 500,00")
  const original = page.getByRole("row").filter({ has: page.getByRole("checkbox", { name: "Incluir Quarto na proposta", exact: true }) })
  await expect(original).toContainText("Enviado")
})

test("título igual ao nome do projeto não se repete no cabeçalho", async ({ page }) => {
  const customer = await createCustomer(page.request, { name: "Cliente E2E Cabeçalho" })
  const material = await createMaterial(page.request, { name: "Material E2E Cabeçalho", unitPrice: 10 })
  const quote = await createQuote(page.request, {
    customerId: customer.id,
    newProjectName: "Cozinha E2E",
    title: "Cozinha E2E",
    material,
  })

  await page.goto(`/orcamentos/cadastro?id=${quote.id}`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cozinha E2E")
})
