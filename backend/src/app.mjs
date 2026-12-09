import express from 'express'
import { createAuthMiddleware } from './middleware/auth.mjs'
import { createAccountRouter } from './routes/account.mjs'
import { createAssetsRouter } from './routes/assets.mjs'
import { createExercisesRouter } from './routes/exercises.mjs'
import { createGamesRouter } from './routes/games.mjs'
import { createPostsRouter } from './routes/posts.mjs'
import { createTeamsRouter } from './routes/teams.mjs'
import { createTrainingRouter } from './routes/training.mjs'
import { createUsersRouter } from './routes/users.mjs'

export function createBackendApp({ pool, config }) {
  const app = express()
  app.disable('x-powered-by')

  // strict: false 支持 /api/team/accept 等接口发送 JSON 顶层字符串
  app.use(express.json({ limit: '1mb', strict: false }))
  app.use(createAuthMiddleware(pool, config))

  app.use(createAccountRouter(pool, config))
  app.use(createUsersRouter(pool))
  app.use(createPostsRouter(pool))
  app.use(createTeamsRouter(pool, config))
  app.use(createGamesRouter(pool, config))
  app.use(createExercisesRouter(pool, config))
  app.use(createTrainingRouter(pool, config))
  app.use(createAssetsRouter(config))

  app.use('/api', (_req, res) => {
    res.status(404).json({ title: '接口不存在。', status: 404 })
  })

  app.use((error, _req, res, _next) => {
    const status = Number(error?.status) || 500
    const title = status < 500 ? error.message : '服务器内部错误，请稍后重试。'
    if (status >= 500) {
      console.error('[backend error]', error?.code || error?.message || error)
    }
    res.status(status).json({ title, status })
  })

  return app
}
