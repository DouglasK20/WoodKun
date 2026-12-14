import "dotenv/config"
import { drizzle } from "drizzle-orm/mysql2"
import mysql from "mysql2/promise"

import { requireEnv } from "@/utils/ensure"

import * as schema from "./schema"

const pool = mysql.createPool({ uri: requireEnv("DATABASE_URL") })

// Toda conexão trabalha em UTC. O Drizzle lê/grava colunas timestamp assumindo UTC; se a sessão do MySQL
// estiver em outro fuso (o servidor local está em -03), os horários aparecem deslocados e o dia/mês pode mudar.
// As consultas de uma conexão rodam em ordem, então este SET sempre executa antes de qualquer outra.
// sql_mode estrito (o padrão do MySQL 8), qualquer que seja a configuração do servidor: sem ele, o MySQL
// grava valores inválidos sem reclamar (ex.: 0 numa coluna obrigatória que ficou sem valor, texto cortado)
const SQL_MODE = "ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION"
pool.on("connection", (connection) => {
  connection.query(`SET time_zone = '+00:00', sql_mode = '${SQL_MODE}'`)
})

export const db = drizzle(pool, { schema, mode: "default" })
