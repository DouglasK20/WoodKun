import { expect, test } from "@playwright/test"

import { createCustomer, createMaterial, createQuote, updateMaterial } from "@e2e/api"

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
  // Enviado pode ser substituído (vem marcado); aqui o original continua como está
  const dialog = page.getByRole("dialog")
  await dialog.getByRole("checkbox", { name: /Marcar o original como Substituído/ }).click()
  await dialog.getByRole("button", { name: "Duplicar", exact: true }).click()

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

test("duplicar e substituir marca o original como Substituído", async ({ page }) => {
  const customer = await createCustomer(page.request, { name: "Cliente E2E Substituir" })
  const material = await createMaterial(page.request, { name: "Material E2E Substituir", unitPrice: 100 })
  const quote = await createQuote(page.request, {
    customerId: customer.id,
    newProjectName: "Casa E2E Substituir",
    title: "Sala",
    status: "sent",
    material,
  })

  await page.goto(`/projetos/cadastro?id=${quote.projectId}`)
  await page.getByRole("row", { name: /Sala/ }).getByRole("button", { name: "Duplicar" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("checkbox", { name: /Marcar o original como Substituído/ })).toBeChecked()
  await dialog.getByRole("button", { name: "Duplicar", exact: true }).click()

  // Fica na tela do projeto: a cópia entra como rascunho e o original vira Substituído
  await expect(page.getByRole("row", { name: /Sala \(cópia\)/ })).toContainText("Rascunho")
  const original = page.getByRole("row").filter({ has: page.getByRole("checkbox", { name: "Incluir Sala na proposta", exact: true }) })
  await expect(original).toContainText("Substituído")
  const history = await (await page.request.get(`/api/quotes/${quote.id}`)).json()
  expect(history.status).toBe("superseded")
})

test("orçamento aprovado pode ser duplicado, mas não substituído", async ({ page }) => {
  const customer = await createCustomer(page.request, { name: "Cliente E2E Aprovado" })
  const material = await createMaterial(page.request, { name: "Material E2E Aprovado", unitPrice: 100 })
  const quote = await createQuote(page.request, {
    customerId: customer.id,
    newProjectName: "Casa E2E Aprovado",
    title: "Cozinha",
    status: "approved",
    material,
  })

  await page.goto(`/orcamentos/cadastro?id=${quote.id}`)
  await page.getByRole("button", { name: "Duplicar orçamento" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("checkbox")).toHaveCount(0)
  await expect(dialog).toContainText("O original está aprovado e continua como está.")

  // A API também recusa
  const response = await page.request.post(`/api/quotes/${quote.id}/duplicate`, { data: { supersedeOriginal: true } })
  expect(response.status()).toBe(400)
})

test("atualizar preços do rascunho traz o preço atual do material", async ({ page }) => {
  const customer = await createCustomer(page.request, { name: "Cliente E2E Preços" })
  const material = await createMaterial(page.request, { name: "Material E2E Preços", unitPrice: 100 })
  const quote = await createQuote(page.request, {
    customerId: customer.id,
    newProjectName: "Casa E2E Preços",
    title: "Banheiro",
    material,
    quantity: 2,
  })
  await updateMaterial(page.request, material, { unitPrice: 150 })

  await page.goto(`/orcamentos/cadastro?id=${quote.id}`)
  await page.getByRole("button", { name: "Atualizar preços" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("row", { name: /Material E2E Preços/ })).toContainText("R$ 100,00")
  await expect(dialog.getByRole("row", { name: /Material E2E Preços/ })).toContainText("R$ 150,00")
  await dialog.getByRole("button", { name: "Aplicar 1 preço" }).click()

  // Só vale depois de salvar
  await page.getByRole("button", { name: "Salvar", exact: true }).click()
  await expect(page.getByText("Orçamento atualizado")).toBeVisible()
  const saved = await (await page.request.get(`/api/quotes/${quote.id}`)).json()
  expect(saved.items[0].unitPrice).toBe(150)
  expect(saved.total).toBe(300)

  // Enviado mantém os preços que o cliente viu: sem o botão
  await page.request.put(`/api/quotes/${quote.id}`, { data: { ...toQuoteInput(saved, customer.id), status: "sent" } })
  await page.reload()
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.getByRole("button", { name: "Atualizar preços" })).toHaveCount(0)
})

// Orçamento da API (GET) → corpo do PUT
function toQuoteInput(quote: Record<string, unknown> & { items: Record<string, unknown>[] }, customerId: number) {
  return {
    customerId,
    projectId: quote.projectId,
    newProjectName: "",
    title: quote.title,
    status: quote.status,
    discount: quote.discount,
    validUntil: quote.validUntil ?? "",
    notes: quote.notes ?? "",
    paymentTerms: quote.paymentTerms ?? "",
    deliveryTerms: quote.deliveryTerms ?? "",
    items: quote.items.map(({ type, materialId, productId, description, measurementUnit, quantity, unitPrice }) => ({
      type,
      materialId,
      productId,
      description,
      measurementUnit,
      quantity,
      unitPrice,
    })),
  }
}
