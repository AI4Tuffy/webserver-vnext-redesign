import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import mysql from 'mysql2/promise'

export function createPool(mysqlConfig) {
  return mysql.createPool({
    host: mysqlConfig.host,
    port: mysqlConfig.port,
    user: mysqlConfig.user,
    password: mysqlConfig.password,
    database: mysqlConfig.database,
    waitForConnections: true,
    connectionLimit: mysqlConfig.connectionLimit || 10,
    charset: 'utf8mb4',
    multipleStatements: false,
  })
}

export async function initDatabase(config, logger = console) {
  const { host, port, user, password, database } = config.mysql
  const schemaSql = readFileSync(join(config.sqlDir, 'schema.sql'), 'utf8')
  const seedSql = readFileSync(join(config.sqlDir, 'seed.sql'), 'utf8')

  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    charset: 'utf8mb4',
    multipleStatements: true,
  })

  try {
    const dbName = database.replace(/[^a-zA-Z0-9_]/g, '')
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
    await conn.query(`USE \`${dbName}\``)

    const schemaBody = schemaSql
      .replace(/CREATE DATABASE[\s\S]*?;/gi, '')
      .replace(/USE\s+`?yinyu_course`?\s*;/gi, '')
    await conn.query(schemaBody)

    const [rows] = await conn.query('SELECT COUNT(*) AS cnt FROM `users`')
    if (Number(rows[0]?.cnt ?? 0) === 0) {
      const seedBody = seedSql.replace(/USE\s+`?yinyu_course`?\s*;/gi, '')
      await conn.query(seedBody)
      logger.info(`[db] 已初始化表结构并写入初始种子数据（database=${dbName}）`)
    } else {
      logger.info(`[db] 数据库已就绪（database=${dbName}，已有 ${rows[0].cnt} 位用户）`)
    }
  } finally {
    await conn.end()
  }
}

export async function waitForDatabase(config, { retries = 20, delayMs = 1500, logger = console } = {}) {
  let lastError
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const conn = await mysql.createConnection({
        host: config.mysql.host,
        port: config.mysql.port,
        user: config.mysql.user,
        password: config.mysql.password,
      })
      await conn.ping()
      await conn.end()
      return
    } catch (error) {
      lastError = error
      logger.warn(`[db] 等待 MySQL 就绪 (${attempt}/${retries})...`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
  throw lastError
}
