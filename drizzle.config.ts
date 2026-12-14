import "dotenv/config"
import { defineConfig } from "drizzle-kit"

import { requireEnv } from "./src/utils/ensure"

export default defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: requireEnv("DATABASE_URL"),
  },
})
