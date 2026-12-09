import { Router } from 'express'
import { parseJson } from '../security.mjs'

function toPostInfo(row) {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    isPinned: Boolean(row.is_pinned),
    tags: parseJson(row.tags_json, []),
    authorAvatar: null,
    authorName: row.author_name || 'YINYU 教研组',
    time: Number(row.published_at),
  }
}

export function createPostsRouter(pool) {
  const router = Router()

  router.get('/api/posts', async (_req, res, next) => {
    try {
      const [rows] = await pool.execute(
        `SELECT id, title, summary, is_pinned, tags_json, author_name, published_at
         FROM posts
         ORDER BY is_pinned DESC, published_at DESC`
      )
      res.json(rows.map(toPostInfo))
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/posts/latest', async (_req, res, next) => {
    try {
      const [rows] = await pool.execute(
        `SELECT id, title, summary, is_pinned, tags_json, author_name, published_at
         FROM posts
         ORDER BY published_at DESC
         LIMIT 5`
      )
      res.json(rows.map(toPostInfo))
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/posts/:id', async (req, res, next) => {
    try {
      const [rows] = await pool.execute(
        `SELECT id, title, summary, content, is_pinned, tags_json, author_name, published_at
         FROM posts
         WHERE id = ?
         LIMIT 1`,
        [req.params.id]
      )
      if (rows.length === 0) {
        return res.status(404).json({ title: '公告不存在。', status: 404 })
      }
      const row = rows[0]
      return res.json({
        ...toPostInfo(row),
        content: row.content,
      })
    } catch (error) {
      return next(error)
    }
  })

  return router
}
