import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const srcDir = dirname(fileURLToPath(import.meta.url))
export const backendRoot = resolve(srcDir, '..')

export function loadConfig(env = process.env) {
  return {
    host: env.BACKEND_HOST || '127.0.0.1',
    port: Number(env.BACKEND_PORT || 8080),
    mysql: {
      host: env.MYSQL_HOST || '127.0.0.1',
      port: Number(env.MYSQL_PORT || 3306),
      user: env.MYSQL_USER || 'yinyu',
      password: env.MYSQL_PASSWORD ?? 'yinyu_course_pass',
      database: env.MYSQL_DATABASE || 'yinyu_course',
      connectionLimit: Number(env.MYSQL_POOL_LIMIT || 10),
    },
    autoInitDb: env.AUTO_INIT_DB !== 'false',
    uploadDir: resolve(backendRoot, env.UPLOAD_DIR || './uploads'),
    attachmentsDir: resolve(backendRoot, 'assets', 'attachments'),
    sqlDir: resolve(backendRoot, 'sql'),
    sessionCookieName: 'yinyu_session',
    sessionTtlMs: 7 * 24 * 60 * 60 * 1000,
  }
}
