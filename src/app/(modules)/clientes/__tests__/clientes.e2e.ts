import { expect, test } from "@playwright/test"

import { createCustomer, createMaterial, createQuote } from "@e2e/api"

test("cadastra cliente, valida CPF e lista os projetos dele", async ({ page }) => {
  await page.goto("/clientes/cadastro")
  await page.getByLabel("Nome").fill("Cliente E2E Cadastro")
  await page.getByLabel("CPF/CNPJ").fill("529.982.247-24")
  await page.getByRole("button", { name: "Salvar", exact: true }).click()
  await expect(page.getByText("CPF ou CNPJ inválido")).toBeVisible()

  await page.getByLabel("CPF/CNPJ").fill("529.982.247-25")
  await page.getByRole("button", { name: "Salvar", exact: true }).click()
  await expect(page.getByText("Cliente cadastrado")).toBeVisible()
  // Cadastro novo vira a edição do registro criado
  await expect(page).toHaveURL(/\/clientes\/cadastro\?id=\d+/)
  const customerId = Number(new URL(page.url()).searchParams.get("id"))

  // Sem projetos ainda
  await page.getByRole("tab", { name: /Projetos/ }).click()
  await expect(page.getByText("Nenhum projeto para este cliente.")).toBeVisible()

  // Com um projeto (criado junto com o orçamento), a aba mostra o projeto e o status
  const material = await createMaterial(page.request, { name: "Material E2E Cliente", unitPrice: 100 })
  await createQuote(page.request, { customerId, newProjectName: "Casa E2E Cliente", title: "Sala", status: "sent", material })
  await page.reload()
  await page.getByRole("tab", { name: /Projetos/ }).click()
  const row = page.getByRole("row", { name: /Casa E2E Cliente/ })
  await expect(row).toContainText("Em negociação")
  await expect(row).toContainText("R$ 100,00")

  // "Novo projeto" abre o cadastro com o cliente já escolhido
  await page.getByRole("link", { name: "Novo projeto" }).click()
  await expect(page).toHaveURL(new RegExp(`/projetos/cadastro\\?cliente=${customerId}`))
  await expect(page.locator("form")).toContainText("Cliente E2E Cadastro")
})

test("busca sem resultado diz que nada foi encontrado, não que não há cadastro", async ({ page }) => {
  await createCustomer(page.request, { name: "Cliente E2E Busca" })
  await page.goto("/clientes")
  await expect(page.getByRole("row", { name: /Cliente E2E Busca/ })).toBeVisible()
  await page.getByPlaceholder(/buscar/i).fill("zzz-nada")
  await expect(page.getByText('Nenhum resultado para "zzz-nada".')).toBeVisible()
})
