import { existsSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { Router } from 'express'

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

export function createAssetsRouter(config) {
  const router = Router()

  router.get('/assets/avatars/:fileName', (req, res) => {
    const safeName = basename(String(req.params.fileName || ''))
    if (!safeName || safeName !== req.params.fileName) {
      return res.status(400).json({ title: '非法文件名。', status: 400 })
    }
    const fullPath = join(config.uploadDir, 'avatars', safeName)
    if (!existsSync(fullPath)) {
      return res.status(404).json({ title: '头像文件不存在。', status: 404 })
    }
    const contentType = MIME_MAP[extname(safeName).toLowerCase()] || 'application/octet-stream'
    res.setHeader('Content-Type', contentType)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'public, max-age=86400')
    return res.send(readFileSync(fullPath))
  })

  return router
}
