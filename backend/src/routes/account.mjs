import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Router } from 'express'
import {
  clearSessionCookie,
  requireAuth,
  setSessionCookie,
  toProfileDto,
} from '../middleware/auth.mjs'
import { readUploadedImage } from '../middleware/multipart.mjs'
import {
  formatUtc8Date,
  generateSessionToken,
  generateUuid,
  hashPassword,
  parseJson,
  sha256Hex,
  verifyPassword,
} from '../security.mjs'

export function createAccountRouter(pool, config) {
  const router = Router()

  router.get('/healthz', async (_req, res) => {
    try {
      await pool.query('SELECT 1')
      res.json({ status: 'Healthy', database: 'Connected' })
    } catch {
      res.status(503).json({ status: 'Unhealthy', database: 'Disconnected' })
    }
  })

  router.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1')
      res.json({ status: 'Healthy' })
    } catch {
      res.status(503).json({ status: 'Unhealthy' })
    }
  })

  router.get('/api/config', (_req, res) => {
    res.json({
      title: 'YINYU',
      slogan: '安全综合演练平台',
      description: '网络空间安全学院 · 安全综合演练与解题手账平台',
      footerInfo: null,
      customTheme: null,
      apiPublicKey: null,
      logoUrl: null,
      portMapping: 'Default',
      defaultLifetime: 120,
      extensionDuration: 120,
      renewalWindow: 10,
    })
  })

  router.get('/api/captcha', (_req, res) => {
    res.json({ type: 'None' })
  })

  router.get('/api/account/capabilities', (_req, res) => {
    res.json({
      allowPasswordLogin: true,
      allowRegister: true,
      passwordRecoveryAvailable: false,
      emailConfirmationRequired: false,
      portalSso: { enabled: false, entryUrl: null },
    })
  })

  router.post('/api/account/register', async (req, res, next) => {
    try {
      const userName = String(req.body?.userName ?? '').trim()
      const email = String(req.body?.email ?? '').trim()
      const password = String(req.body?.password ?? '')

      if (userName.length < 3 || userName.length > 32) {
        return res.status(400).json({ title: '用户名长度需在 3 到 32 个字符之间。', status: 400 })
      }
      if (!email || !email.includes('@')) {
        return res.status(400).json({ title: '请输入有效的邮箱地址。', status: 400 })
      }
      if (password.length < 6) {
        return res.status(400).json({ title: '密码长度至少为 6 位。', status: 400 })
      }

      const [existing] = await pool.execute(
        'SELECT id, user_name, email FROM users WHERE user_name = ? OR email = ? LIMIT 1',
        [userName, email]
      )
      if (existing.length > 0) {
        const conflict = existing[0].user_name === userName ? '该用户名已被注册。' : '该邮箱已被注册。'
        return res.status(400).json({ title: conflict, status: 400 })
      }

      const now = Date.now()
      const userId = generateUuid()
      const passwordHash = hashPassword(password)
      const sessionToken = generateSessionToken()

      const conn = await pool.getConnection()
      try {
        await conn.beginTransaction()
        await conn.execute(
          `INSERT INTO users (id, user_name, email, password_hash, role, bio, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'User', '', ?, ?)`,
          [userId, userName, email, passwordHash, now, now]
        )
        await conn.execute(
          'INSERT INTO user_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
          [sessionToken, userId, now + config.sessionTtlMs, now]
        )
        await conn.commit()
      } catch (err) {
        await conn.rollback()
        throw err
      } finally {
        conn.release()
      }

      setSessionCookie(res, config.sessionCookieName, sessionToken, config.sessionTtlMs)
      return res.json({
        title: '注册成功并已自动登录。',
        data: 'LoggedIn',
        status: 200,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/account/login', async (req, res, next) => {
    try {
      const userName = String(req.body?.userName ?? '').trim()
      const password = String(req.body?.password ?? '')
      if (!userName || !password) {
        return res.status(400).json({ title: '请输入用户名和密码。', status: 400 })
      }

      const [rows] = await pool.execute(
        'SELECT id, password_hash FROM users WHERE user_name = ? OR email = ? LIMIT 1',
        [userName, userName]
      )
      if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
        return res.status(401).json({ title: '用户名或密码不正确。', status: 401 })
      }

      const now = Date.now()
      const token = generateSessionToken()
      await pool.execute(
        'INSERT INTO user_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
        [token, rows[0].id, now + config.sessionTtlMs, now]
      )

      setSessionCookie(res, config.sessionCookieName, token, config.sessionTtlMs)
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/account/logout', async (req, res, next) => {
    try {
      if (req.sessionToken) {
        await pool.execute('DELETE FROM user_sessions WHERE token = ?', [req.sessionToken])
      }
      clearSessionCookie(res, config.sessionCookieName)
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/account/profile', requireAuth, (req, res) => {
    res.json(toProfileDto(req.user))
  })

  router.get('/api/account/summary', requireAuth, async (req, res, next) => {
    try {
      const userId = req.user.id

      const [[solvedRow]] = await pool.execute(
        `SELECT COUNT(DISTINCT CONCAT(source_type, ':', COALESCE(challenge_id, exercise_id))) AS solved
         FROM submissions
         WHERE user_id = ? AND answer_result = 'Accepted'`,
        [userId]
      )

      const [subDates] = await pool.execute(
        'SELECT submitted_at FROM submissions WHERE user_id = ?',
        [userId]
      )
      const [checkinDates] = await pool.execute(
        'SELECT checkin_date FROM training_checkins WHERE user_id = ?',
        [userId]
      )
      const [chapterDates] = await pool.execute(
        'SELECT opened_at FROM chapter_progress WHERE user_id = ?',
        [userId]
      )

      const activeDaySet = new Set()
      for (const row of subDates) activeDaySet.add(formatUtc8Date(row.submitted_at))
      for (const row of checkinDates) activeDaySet.add(row.checkin_date)
      for (const row of chapterDates) activeDaySet.add(formatUtc8Date(row.opened_at))

      const [continuing] = await pool.execute(
        `SELECT cp.course_id, cp.chapter_id, c.title AS course_title, ch.title AS chapter_title
         FROM chapter_progress cp
         JOIN courses c ON c.id = cp.course_id
         JOIN course_chapters ch ON ch.id = cp.chapter_id
         JOIN course_enrollments ce ON ce.course_id = cp.course_id AND ce.user_id = cp.user_id AND ce.status = 'Approved'
         WHERE cp.user_id = ? AND cp.progress_status != 'Completed'
         ORDER BY cp.opened_at DESC
         LIMIT 3`,
        [userId]
      )

      const continueItems = continuing.length > 0
        ? continuing.map((item) => ({
            id: `chapter-${item.chapter_id}`,
            kind: 'training',
            title: item.course_title,
            subtitle: item.chapter_title,
            route: `/training/courses/${item.course_id}/chapters/${item.chapter_id}`,
          }))
        : [{ id: 'practice', kind: 'practice', title: '自主练习', subtitle: '继续刷题巩固知识点', route: '/practice' }]

      res.json({
        id: req.user.id,
        userName: req.user.user_name,
        role: req.user.role,
        bio: req.user.bio ?? null,
        avatar: req.user.avatar_url ?? null,
        solved: Number(solvedRow?.solved ?? 0),
        activeDays: activeDaySet.size,
        runningInstances: 0,
        continueItems,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/account/update', requireAuth, async (req, res, next) => {
    try {
      const userId = req.user.id
      const userName = req.body?.userName != null ? String(req.body.userName).trim() : req.user.user_name
      const bio = req.body?.bio !== undefined ? String(req.body.bio ?? '').slice(0, 255) : req.user.bio
      const phone = req.body?.phone !== undefined ? String(req.body.phone ?? '').slice(0, 32) || null : req.user.phone
      const realName = req.body?.realName !== undefined ? String(req.body.realName ?? '').slice(0, 64) || null : req.user.real_name
      const stdNumber = req.body?.stdNumber !== undefined ? String(req.body.stdNumber ?? '').slice(0, 64) || null : req.user.std_number

      if (userName.length < 3 || userName.length > 32) {
        return res.status(400).json({ title: '用户名长度需在 3 到 32 个字符之间。', status: 400 })
      }
      if (userName !== req.user.user_name) {
        const [dup] = await pool.execute('SELECT id FROM users WHERE user_name = ? AND id != ? LIMIT 1', [userName, userId])
        if (dup.length > 0) {
          return res.status(400).json({ title: '该用户名已被占用。', status: 400 })
        }
      }

      await pool.execute(
        `UPDATE users
         SET user_name = ?, bio = ?, phone = ?, real_name = ?, std_number = ?, updated_at = ?
         WHERE id = ?`,
        [userName, bio, phone, realName, stdNumber, Date.now(), userId]
      )
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/account/avatar', requireAuth, async (req, res, next) => {
    try {
      const image = await readUploadedImage(req)
      const avatarDir = join(config.uploadDir, 'avatars')
      mkdirSync(avatarDir, { recursive: true })
      const fileName = `user-${req.user.id}-${Date.now()}${image.ext}`
      writeFileSync(join(avatarDir, fileName), image.buffer)
      const avatarUrl = `/assets/avatars/${fileName}`
      await pool.execute('UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?', [avatarUrl, Date.now(), req.user.id])
      return res.json(avatarUrl)
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/account/changepassword', requireAuth, async (req, res, next) => {
    try {
      const oldPassword = String(req.body?.old ?? '')
      const newPassword = String(req.body?.new ?? '')
      if (newPassword.length < 6) {
        return res.status(400).json({ title: '新密码长度至少为 6 位。', status: 400 })
      }

      const [rows] = await pool.execute('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [req.user.id])
      if (rows.length === 0 || !verifyPassword(oldPassword, rows[0].password_hash)) {
        return res.status(400).json({ title: '原密码不正确。', status: 400 })
      }

      await pool.execute('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [
        hashPassword(newPassword),
        Date.now(),
        req.user.id,
      ])
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/account/changeemail', requireAuth, async (req, res, next) => {
    try {
      const newMail = String(req.body?.newMail ?? '').trim()
      if (!newMail || !newMail.includes('@')) {
        return res.status(400).json({ title: '请输入有效的邮箱地址。', status: 400 })
      }
      const [dup] = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1', [newMail, req.user.id])
      if (dup.length > 0) {
        return res.status(400).json({ title: '该邮箱已被其他账户使用。', status: 400 })
      }
      await pool.execute('UPDATE users SET email = ?, updated_at = ? WHERE id = ?', [newMail, Date.now(), req.user.id])
      return res.json({ title: '邮箱已更新。', data: false, status: 200 })
    } catch (error) {
      return next(error)
    }
  })

  // API Token 管理
  router.get('/api/tokens', requireAuth, async (req, res, next) => {
    try {
      const [rows] = await pool.execute(
        `SELECT id, name, creator_id, scopes_json, resources_json, requests_per_minute,
                created_at, expires_at, last_used_at, revoked_at
         FROM api_tokens
         WHERE creator_id = ?
         ORDER BY created_at DESC`,
        [req.user.id]
      )
      res.json(
        rows.map((row) => ({
          id: row.id,
          name: row.name,
          creatorId: row.creator_id,
          scopes: parseJson(row.scopes_json, []),
          resources: parseJson(row.resources_json, []),
          requestsPerMinute: Number(row.requests_per_minute),
          createdAt: Number(row.created_at),
          expiresAt: row.expires_at ? Number(row.expires_at) : null,
          lastUsedAt: row.last_used_at ? Number(row.last_used_at) : null,
          revokedAt: row.revoked_at ? Number(row.revoked_at) : null,
        }))
      )
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/tokens', requireAuth, async (req, res, next) => {
    try {
      const name = String(req.body?.name ?? '').trim()
      if (!name || name.length > 128) {
        return res.status(400).json({ title: '令牌名称不能为空且不超过 128 字。', status: 400 })
      }
      const scopes = Array.isArray(req.body?.scopes) && req.body.scopes.length > 0 ? req.body.scopes : ['read:profile']
      const resources = Array.isArray(req.body?.resources) ? req.body.resources : []
      const rpm = Math.max(1, Math.min(10000, Number(req.body?.requestsPerMinute || 60)))
      const expiresAt = req.body?.expiresAt ? Number(req.body.expiresAt) : null
      const now = Date.now()
      const id = generateUuid()
      const plainTextToken = `yinyu_${generateSessionToken().slice(0, 40)}`
      const tokenHash = sha256Hex(plainTextToken)

      await pool.execute(
        `INSERT INTO api_tokens (id, creator_id, name, token_hash, scopes_json, resources_json, requests_per_minute, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, req.user.id, name, tokenHash, JSON.stringify(scopes), JSON.stringify(resources), rpm, now, expiresAt]
      )

      return res.json({
        plainTextToken,
        info: {
          id,
          name,
          creatorId: req.user.id,
          scopes,
          resources,
          requestsPerMinute: rpm,
          createdAt: now,
          expiresAt,
          lastUsedAt: null,
          revokedAt: null,
        },
      })
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/api/tokens/:id', requireAuth, async (req, res, next) => {
    try {
      const [result] = await pool.execute(
        'UPDATE api_tokens SET revoked_at = ? WHERE id = ? AND creator_id = ? AND revoked_at IS NULL',
        [Date.now(), req.params.id, req.user.id]
      )
      if (result.affectedRows === 0) {
        return res.status(404).json({ title: '未找到可吊销的令牌。', status: 404 })
      }
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  return router
}
