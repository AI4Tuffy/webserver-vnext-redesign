import { loadConfig } from './config.mjs'
import { initDatabase, waitForDatabase } from './db.mjs'

async function main() {
  const config = loadConfig()
  await waitForDatabase(config)
  await initDatabase(config)
  console.log('[db:init] 完成。')
}

main().catch((error) => {
  console.error('[db:init] 失败:', error)
  process.exit(1)
})
