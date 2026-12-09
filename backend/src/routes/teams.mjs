import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.mjs'
import { readUploadedImage } from '../middleware/multipart.mjs'
import { generateInviteToken } from '../security.mjs'

async function loadTeamDtos(pool, teamIds) {
  if (teamIds.length === 0) return []
  const placeholders = teamIds.map(() => '?').join(',')
  const [teams] = await pool.execute(
    `SELECT id, name, bio, avatar_url, locked FROM teams WHERE id IN (${placeholders}) ORDER BY id ASC`,
    teamIds
  )
  const [members] = await pool.execute(
    `SELECT tm.team_id, tm.is_captain, u.id, u.user_name, u.bio, u.avatar_url
     FROM team_members tm
     JOIN users u ON u.id = tm.user_id
     WHERE tm.team_id IN (${placeholders})
     ORDER BY tm.is_captain DESC, tm.joined_at ASC`,
    teamIds
  )

  const membersByTeam = new Map()
  for (const m of members) {
    const list = membersByTeam.get(m.team_id) ?? []
    list.push({
      id: m.id,
      userName: m.user_name,
      bio: m.bio ?? null,
      avatar: m.avatar_url ?? null,
      captain: Boolean(m.is_captain),
    })
    membersByTeam.set(m.team_id, list)
  }

  return teams.map((t) => ({
    id: Number(t.id),
    name: t.name,
    bio: t.bio ?? null,
    avatar: t.avatar_url ?? null,
    locked: Boolean(t.locked),
    members: membersByTeam.get(t.id) ?? [],
  }))
}

async function isCaptain(pool, teamId, userId) {
  const [rows] = await pool.execute(
    'SELECT is_captain FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1',
    [teamId, userId]
  )
  return rows.length > 0 && Boolean(rows[0].is_captain)
}

export function createTeamsRouter(pool, config) {
  const router = Router()

  router.get('/api/team', requireAuth, async (req, res, next) => {
    try {
      const [rows] = await pool.execute(
        'SELECT team_id FROM team_members WHERE user_id = ? ORDER BY is_captain DESC, joined_at ASC',
        [req.user.id]
      )
      const teams = await loadTeamDtos(pool, rows.map((r) => r.team_id))
      res.json(teams)
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/team/search', requireAuth, async (req, res, next) => {
    try {
      const hint = String(req.query.hint ?? '').trim()
      const pattern = `%${hint}%`
      const [rows] = await pool.execute(
        'SELECT id FROM teams WHERE name LIKE ? OR bio LIKE ? ORDER BY id ASC LIMIT 20',
        [pattern, pattern]
      )
      const teams = await loadTeamDtos(pool, rows.map((r) => r.id))
      res.json(teams)
    } catch (error) {
      next(error)
    }
  })

  router.post('/api/team', requireAuth, async (req, res, next) => {
    try {
      const name = String(req.body?.name ?? '').trim()
      const bio = String(req.body?.bio ?? '').trim().slice(0, 255)
      if (!name || name.length > 20) {
        return res.status(400).json({ title: '战队名称需为 1 到 20 个字符。', status: 400 })
      }
      const [dup] = await pool.execute('SELECT id FROM teams WHERE name = ? LIMIT 1', [name])
      if (dup.length > 0) {
        return res.status(400).json({ title: '该战队名称已被使用。', status: 400 })
      }

      const now = Date.now()
      const inviteToken = generateInviteToken()
      const conn = await pool.getConnection()
      let teamId
      try {
        await conn.beginTransaction()
        const [insertRes] = await conn.execute(
          `INSERT INTO teams (name, bio, invite_token, locked, created_at, updated_at)
           VALUES (?, ?, ?, 0, ?, ?)`,
          [name, bio || null, inviteToken, now, now]
        )
        teamId = insertRes.insertId
        await conn.execute(
          'INSERT INTO team_members (team_id, user_id, is_captain, joined_at) VALUES (?, ?, 1, ?)',
          [teamId, req.user.id, now]
        )
        await conn.commit()
      } catch (err) {
        await conn.rollback()
        throw err
      } finally {
        conn.release()
      }

      const [team] = await loadTeamDtos(pool, [teamId])
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/team/accept', requireAuth, async (req, res, next) => {
    try {
      const token = (typeof req.body === 'string' ? req.body : String(req.body?.token ?? '')).trim()
      if (!token) return res.status(400).json({ title: '请输入邀请码。', status: 400 })

      const [teams] = await pool.execute('SELECT id, locked FROM teams WHERE invite_token = ? LIMIT 1', [token])
      if (teams.length === 0) return res.status(404).json({ title: '邀请码无效或已失效。', status: 404 })
      if (teams[0].locked) return res.status(400).json({ title: '该战队已锁定，暂不接受新成员。', status: 400 })

      const [exists] = await pool.execute(
        'SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1',
        [teams[0].id, req.user.id]
      )
      if (exists.length > 0) return res.status(400).json({ title: '你已经在该战队中。', status: 400 })

      await pool.execute(
        'INSERT INTO team_members (team_id, user_id, is_captain, joined_at) VALUES (?, ?, 0, ?)',
        [teams[0].id, req.user.id, Date.now()]
      )
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/team/:id', async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!Number.isInteger(teamId) || teamId <= 0) return res.status(400).json({ title: '无效的战队编号。', status: 400 })
      const [team] = await loadTeamDtos(pool, [teamId])
      if (!team) return res.status(404).json({ title: '战队不存在。', status: 404 })
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/team/:id', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可修改战队信息。', status: 403 })
      }
      const name = String(req.body?.name ?? '').trim()
      const bio = String(req.body?.bio ?? '').trim().slice(0, 255)
      if (!name || name.length > 20) {
        return res.status(400).json({ title: '战队名称需为 1 到 20 个字符。', status: 400 })
      }
      const [dup] = await pool.execute('SELECT id FROM teams WHERE name = ? AND id != ? LIMIT 1', [name, teamId])
      if (dup.length > 0) return res.status(400).json({ title: '该战队名称已被使用。', status: 400 })

      await pool.execute('UPDATE teams SET name = ?, bio = ?, updated_at = ? WHERE id = ?', [
        name,
        bio || null,
        Date.now(),
        teamId,
      ])
      const [team] = await loadTeamDtos(pool, [teamId])
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/team/:id/avatar', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可更换队徽。', status: 403 })
      }
      const image = await readUploadedImage(req)
      const avatarDir = join(config.uploadDir, 'avatars')
      mkdirSync(avatarDir, { recursive: true })
      const fileName = `team-${teamId}-${Date.now()}${image.ext}`
      writeFileSync(join(avatarDir, fileName), image.buffer)
      const avatarUrl = `/assets/avatars/${fileName}`
      await pool.execute('UPDATE teams SET avatar_url = ?, updated_at = ? WHERE id = ?', [avatarUrl, Date.now(), teamId])
      return res.json(avatarUrl)
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/team/:id/invite', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可查看邀请码。', status: 403 })
      }
      const [rows] = await pool.execute('SELECT invite_token FROM teams WHERE id = ? LIMIT 1', [teamId])
      if (rows.length === 0) return res.status(404).json({ title: '战队不存在。', status: 404 })
      return res.json(rows[0].invite_token)
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/team/:id/invite', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可重置邀请码。', status: 403 })
      }
      const nextToken = generateInviteToken()
      await pool.execute('UPDATE teams SET invite_token = ?, updated_at = ? WHERE id = ?', [nextToken, Date.now(), teamId])
      return res.json(nextToken)
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/team/:id/requests', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可查看入队申请。', status: 403 })
      }
      const [rows] = await pool.execute(
        `SELECT r.id, r.team_id, t.name AS team_name, r.message, r.status, r.created_at, r.reviewed_at,
                u.id AS user_id, u.user_name, u.bio, u.avatar_url
         FROM team_join_requests r
         JOIN teams t ON t.id = r.team_id
         JOIN users u ON u.id = r.user_id
         WHERE r.team_id = ? AND r.status = 'Pending'
         ORDER BY r.created_at DESC`,
        [teamId]
      )
      return res.json(
        rows.map((r) => ({
          id: Number(r.id),
          teamId: Number(r.team_id),
          teamName: r.team_name,
          user: {
            id: r.user_id,
            userName: r.user_name,
            bio: r.bio ?? null,
            avatar: r.avatar_url ?? null,
            captain: false,
          },
          message: r.message ?? null,
          status: r.status,
          createdAtUtc: Number(r.created_at),
          reviewedAtUtc: r.reviewed_at ? Number(r.reviewed_at) : null,
        }))
      )
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/team/:id/requests', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      const [teams] = await pool.execute('SELECT id, name, locked FROM teams WHERE id = ? LIMIT 1', [teamId])
      if (teams.length === 0) return res.status(404).json({ title: '战队不存在。', status: 404 })
      if (teams[0].locked) return res.status(400).json({ title: '该战队已锁定。', status: 400 })

      const [member] = await pool.execute(
        'SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1',
        [teamId, req.user.id]
      )
      if (member.length > 0) return res.status(400).json({ title: '你已在该战队中。', status: 400 })

      const [pending] = await pool.execute(
        "SELECT id FROM team_join_requests WHERE team_id = ? AND user_id = ? AND status = 'Pending' LIMIT 1",
        [teamId, req.user.id]
      )
      if (pending.length > 0) return res.status(400).json({ title: '你已提交过入队申请，请等待队长审核。', status: 400 })

      const message = String(req.body?.message ?? '').trim().slice(0, 255) || null
      const now = Date.now()
      const [insertRes] = await pool.execute(
        "INSERT INTO team_join_requests (team_id, user_id, message, status, created_at) VALUES (?, ?, ?, 'Pending', ?)",
        [teamId, req.user.id, message, now]
      )

      return res.json({
        id: Number(insertRes.insertId),
        teamId,
        teamName: teams[0].name,
        user: {
          id: req.user.id,
          userName: req.user.user_name,
          bio: req.user.bio ?? null,
          avatar: req.user.avatar_url ?? null,
          captain: false,
        },
        message,
        status: 'Pending',
        createdAtUtc: now,
        reviewedAtUtc: null,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/team/:id/requests/:requestId', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      const requestId = Number(req.params.requestId)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可审批申请。', status: 403 })
      }
      const accepted = Boolean(req.body?.accepted)
      const now = Date.now()

      const conn = await pool.getConnection()
      try {
        await conn.beginTransaction()
        const [rows] = await conn.execute(
          "SELECT user_id FROM team_join_requests WHERE id = ? AND team_id = ? AND status = 'Pending' FOR UPDATE",
          [requestId, teamId]
        )
        if (rows.length === 0) {
          await conn.rollback()
          return res.status(404).json({ title: '入队申请不存在或已处理。', status: 404 })
        }
        await conn.execute('UPDATE team_join_requests SET status = ?, reviewed_at = ? WHERE id = ?', [
          accepted ? 'Accepted' : 'Rejected',
          now,
          requestId,
        ])
        if (accepted) {
          await conn.execute(
            'INSERT IGNORE INTO team_members (team_id, user_id, is_captain, joined_at) VALUES (?, ?, 0, ?)',
            [teamId, rows[0].user_id, now]
          )
        }
        await conn.commit()
      } catch (err) {
        await conn.rollback()
        throw err
      } finally {
        conn.release()
      }

      const [team] = await loadTeamDtos(pool, [teamId])
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/team/:id/kick/:userId', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      const targetUserId = req.params.userId
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可移出成员。', status: 403 })
      }
      if (targetUserId === req.user.id) {
        return res.status(400).json({ title: '队长不能移出自己，请先移交队长或解散战队。', status: 400 })
      }
      await pool.execute('DELETE FROM team_members WHERE team_id = ? AND user_id = ?', [teamId, targetUserId])
      const [team] = await loadTeamDtos(pool, [teamId])
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  router.put('/api/team/:id/transfer', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      const newCaptainId = String(req.body?.newCaptainId ?? '')
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可移交队长权限。', status: 403 })
      }
      const [member] = await pool.execute(
        'SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1',
        [teamId, newCaptainId]
      )
      if (member.length === 0) return res.status(404).json({ title: '目标成员不在该战队中。', status: 404 })

      const conn = await pool.getConnection()
      try {
        await conn.beginTransaction()
        await conn.execute('UPDATE team_members SET is_captain = 0 WHERE team_id = ?', [teamId])
        await conn.execute('UPDATE team_members SET is_captain = 1 WHERE team_id = ? AND user_id = ?', [
          teamId,
          newCaptainId,
        ])
        await conn.commit()
      } catch (err) {
        await conn.rollback()
        throw err
      } finally {
        conn.release()
      }

      const [team] = await loadTeamDtos(pool, [teamId])
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/team/:id/leave', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (await isCaptain(pool, teamId, req.user.id)) {
        return res.status(400).json({ title: '队长退出前请先移交队长或解散战队。', status: 400 })
      }
      await pool.execute('DELETE FROM team_members WHERE team_id = ? AND user_id = ?', [teamId, req.user.id])
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/api/team/:id', requireAuth, async (req, res, next) => {
    try {
      const teamId = Number(req.params.id)
      if (!(await isCaptain(pool, teamId, req.user.id))) {
        return res.status(403).json({ title: '仅战队队长可解散战队。', status: 403 })
      }
      const [team] = await loadTeamDtos(pool, [teamId])
      if (!team) return res.status(404).json({ title: '战队不存在。', status: 404 })
      await pool.execute('DELETE FROM teams WHERE id = ?', [teamId])
      return res.json(team)
    } catch (error) {
      return next(error)
    }
  })

  return router
}
