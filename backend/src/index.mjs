import { loadConfig } from './config.mjs'
import { createPool, initDatabase, waitForDatabase } from './db.mjs'
import { createBackendApp } from './app.mjs'

async function main() {
  const config = loadConfig()
  await waitForDatabase(config)
  if (config.autoInitDb) {
    await initDatabase(config)
  }

  const pool = createPool(config.mysql)
  const app = createBackendApp({ pool, config })

  const server = app.listen(config.port, config.host, () => {
    console.log(`[yinyu-course-backend] listening on http://${config.host}:${config.port}`)
  })

  const shutdown = async () => {
    server.close()
    await pool.end()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((error) => {
  console.error('[yinyu-course-backend] 启动失败:', error)
  process.exit(1)
})
