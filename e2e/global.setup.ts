// Roda antes dos testes e2e (projeto "setup" do playwright.config.ts):
// cria/zera o banco woodkun_e2e, aplica as migrations, cria o administrador e salva a sessão logada
import { expect, test as setup } from "@playwright/test"
import { drizzle } from "drizzle-orm/mysql2"
import { migrate } from "drizzle-orm/mysql2/migrator"
import mysql from "mysql2/promise"
import { execFileSync } from "node:child_process"
import { rm } from "node:fs/promises"

import { E2E_ADMIN, e2eDatabaseUrl } from "./env"

const ADMIN_STATE = "e2e/.auth/admin.json"

setup("prepara o banco e2e e faz login", async ({ page }) => {
  const url = new URL(e2eDatabaseUrl())
  const database = url.pathname.slice(1)
  // Trava de segurança: este setup apaga todos os dados do banco
  if (!database.endsWith("_e2e")) throw new Error(`O banco dos testes e2e precisa terminar em _e2e (recebido: ${database})`)

  const server = new URL(url)
  server.pathname = "/"
  const admin = await mysql.createConnection({ uri: server.toString() })
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``)
  await admin.end()

  const connection = await mysql.createConnection({ uri: url.toString(), multipleStatements: true })
  await migrate(drizzle(connection), { migrationsFolder: "drizzle" })

  // Zera os dados (menos o registro das migrations). Mais rápido que recriar o banco, e o servidor e2e
  // que já estiver rodando continua com as conexões válidas
  const [tables] = await connection.query<mysql.RowDataPacket[]>(
    "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ? AND table_name <> '__drizzle_migrations'",
    [database]
  )
  await connection.query(
    ["SET FOREIGN_KEY_CHECKS = 0", ...tables.map((table) => `TRUNCATE TABLE \`${table.name}\``), "SET FOREIGN_KEY_CHECKS = 1"].join(";")
  )
  await connection.end()
  await rm("storage/uploads-e2e", { recursive: true, force: true })

  // Mesmo script do `npm run user:create`, apontando para o banco e2e
  execFileSync(
    "npx",
    ["tsx", "src/db/createUser.ts", "--name", E2E_ADMIN.name, "--email", E2E_ADMIN.email, "--password", E2E_ADMIN.password, "--role", "admin"],
    { env: { ...process.env, DATABASE_URL: url.toString() }, stdio: "pipe" }
  )

  await page.goto("/login")
  await page.getByLabel("E-mail").fill(E2E_ADMIN.email)
  await page.getByLabel("Senha", { exact: true }).fill(E2E_ADMIN.password)
  await page.getByRole("button", { name: "Entrar" }).click()
  await expect(page.getByRole("heading", { name: "Início" })).toBeVisible()
  await page.context().storageState({ path: ADMIN_STATE })
})
