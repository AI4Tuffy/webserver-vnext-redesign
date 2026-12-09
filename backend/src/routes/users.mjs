import { Router } from 'express'
import { formatUtc8Date } from '../security.mjs'

const SKILL_DIMENSIONS = [
  { id: 'web', label: 'Web' },
  { id: 'pwn', label: 'Pwn' },
  { id: 'reverse', label: 'Reverse' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'forensics-ir', label: '取证与响应' },
  { id: 'pentest-osint', label: '渗透与情报' },
  { id: 'misc-ai-ppc', label: '综合' },
  { id: 'other', label: '其他' },
]

function categoryToDimensionId(category) {
  switch (String(category || '').toLowerCase()) {
    case 'web':
      return 'web'
    case 'pwn':
      return 'pwn'
    case 'reverse':
      return 'reverse'
    case 'crypto':
      return 'crypto'
    case 'forensics':
    case 'ir':
      return 'forensics-ir'
    case 'osint':
    case 'pentest':
      return 'pentest-osint'
    case 'misc':
    case 'ai':
    case 'ppc':
      return 'misc-ai-ppc'
    default:
      return 'other'
  }
}

function windowDays(windowParam) {
  if (windowParam === '30d') return 30
  if (windowParam === '90d') return 90
  return 365
}

export function createUsersRouter(pool) {
  const router = Router()

  async function resolveUser(rawId, currentUser) {
    if (rawId === 'me') {
      if (!currentUser) return { error: { status: 401, title: '请先登录。' } }
      return { user: currentUser }
    }
    const [rows] = await pool.execute(
      'SELECT id, user_name, role, bio, avatar_url, created_at FROM users WHERE id = ? LIMIT 1',
      [rawId]
    )
    if (rows.length === 0) return { error: { status: 404, title: '用户不存在。' } }
    return { user: rows[0] }
  }

  router.get('/api/users/me/private-overview', async (req, res, next) => {
    try {
      if (!req.user) return res.status(401).json({ title: '请先登录。', status: 401 })
      const userId = req.user.id
      const [enrollments] = await pool.execute(
        'SELECT course_id, status FROM course_enrollments WHERE user_id = ?',
        [userId]
      )
      const approvedIds = enrollments.filter((e) => e.status === 'Approved').map((e) => Number(e.course_id))
      const pendingEnrollments = enrollments.filter((e) => e.status === 'Pending').length

      let learningCourses = 0
      let completedCourses = 0
      for (const cid of approvedIds) {
        const [[totalCh]] = await pool.execute(
          'SELECT COUNT(*) AS cnt FROM course_chapters WHERE course_id = ? AND is_published = 1',
          [cid]
        )
        const [[doneCh]] = await pool.execute(
          "SELECT COUNT(*) AS cnt FROM chapter_progress WHERE course_id = ? AND user_id = ? AND progress_status = 'Completed'",
          [cid, userId]
        )
        const [[openCh]] = await pool.execute(
          'SELECT COUNT(*) AS cnt FROM chapter_progress WHERE course_id = ? AND user_id = ?',
          [cid, userId]
        )
        const total = Number(totalCh?.cnt ?? 0)
        const done = Number(doneCh?.cnt ?? 0)
        if (total > 0 && done >= total) completedCourses += 1
        else if (Number(openCh?.cnt ?? 0) > 0) learningCourses += 1
      }

      return res.json({
        approvedCourses: approvedIds.length,
        learningCourses,
        completedCourses,
        pendingEnrollments,
        submittedTheoryAssignments: 0,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/users/:id', async (req, res, next) => {
    try {
      const { user, error } = await resolveUser(req.params.id, req.user)
      if (error) return res.status(error.status).json(error)

      const [teamRows] = await pool.execute(
        `SELECT t.id, t.name, t.avatar_url
         FROM team_members tm
         JOIN teams t ON t.id = tm.team_id
         WHERE tm.user_id = ?
         ORDER BY tm.is_captain DESC, tm.joined_at ASC
         LIMIT 1`,
        [user.id]
      )
      const publicTeam = teamRows[0]
        ? { id: Number(teamRows[0].id), name: teamRows[0].name, avatar: teamRows[0].avatar_url ?? null }
        : null

      return res.json({
        id: user.id,
        userName: user.user_name,
        role: user.role || 'User',
        bio: user.bio ?? '',
        avatar: user.avatar_url ?? null,
        registeredAt: Number(user.created_at),
        publicTeam,
        taughtCourses: [],
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/users/:id/overview', async (req, res, next) => {
    try {
      const { user, error } = await resolveUser(req.params.id, req.user)
      if (error) return res.status(error.status).json(error)

      const windowParam = String(req.query.window || '365d')
      const days = windowDays(windowParam)
      const now = Date.now()
      const since = now - days * 86400_000

      const [subs] = await pool.execute(
        `SELECT s.source_type, s.game_id, s.challenge_id, s.exercise_id, s.answer_result, s.submitted_at,
                COALESCE(gc.category, ex.category, 'Misc') AS category
         FROM submissions s
         LEFT JOIN game_challenges gc ON gc.id = s.challenge_id
         LEFT JOIN exercises ex ON ex.id = s.exercise_id
         WHERE s.user_id = ? AND s.submitted_at >= ?
         ORDER BY s.submitted_at ASC`,
        [user.id, since]
      )

      const [[courseRow]] = await pool.execute(
        "SELECT COUNT(*) AS cnt FROM course_enrollments WHERE user_id = ? AND status = 'Approved'",
        [user.id]
      )
      const [checkins] = await pool.execute(
        'SELECT checkin_date FROM training_checkins WHERE user_id = ? AND checked_at >= ?',
        [user.id, since]
      )
      const [chapters] = await pool.execute(
        'SELECT opened_at FROM chapter_progress WHERE user_id = ? AND opened_at >= ?',
        [user.id, since]
      )

      const solvedKeys = new Set()
      const gamesSet = new Set()
      const activeDaySet = new Set()
      const byDimension = new Map()
      for (const dim of SKILL_DIMENSIONS) {
        byDimension.set(dim.id, { ...dim, solvedSet: new Set(), attemptedSet: new Set(), submissions: 0, accepted: 0 })
      }

      const dayDelta = new Map()
      let acceptedSubmissions = 0

      for (const sub of subs) {
        const key = `${sub.source_type}:${sub.challenge_id ?? sub.exercise_id}`
        const dateStr = formatUtc8Date(sub.submitted_at)
        activeDaySet.add(dateStr)
        if (sub.game_id) gamesSet.add(sub.game_id)

        const dimId = categoryToDimensionId(sub.category)
        const bucket = byDimension.get(dimId) ?? byDimension.get('other')
        bucket.submissions += 1
        bucket.attemptedSet.add(key)

        if (sub.answer_result === 'Accepted') {
          acceptedSubmissions += 1
          bucket.accepted += 1
          if (!solvedKeys.has(key)) {
            solvedKeys.add(key)
            bucket.solvedSet.add(key)
            dayDelta.set(dateStr, (dayDelta.get(dateStr) ?? 0) + 1)
          }
        }
      }

      for (const row of checkins) activeDaySet.add(row.checkin_date)
      for (const row of chapters) activeDaySet.add(formatUtc8Date(row.opened_at))

      const dimensions = Array.from(byDimension.values()).map((b) => {
        const solved = b.solvedSet.size
        const attempted = b.attemptedSet.size
        const successRate = b.submissions > 0 ? Math.round((b.accepted / b.submissions) * 100) : 0
        const benchmarkP90 = 5
        const radarValue = Math.min(100, Math.round((solved / benchmarkP90) * 100))
        return {
          id: b.id,
          label: b.label,
          solved,
          attempted,
          submissions: b.submissions,
          acceptedSubmissions: b.accepted,
          successRate,
          benchmarkP90,
          radarValue,
          sampleSufficient: b.submissions >= 1,
        }
      })

      const trend = []
      let cumulative = 0
      for (let i = days - 1; i >= 0; i -= 1) {
        const dateStr = formatUtc8Date(now - i * 86400_000)
        const delta = dayDelta.get(dateStr) ?? 0
        cumulative += delta
        trend.push({ date: dateStr, cumulativeSolved: cumulative, delta })
      }

      const totalSubs = subs.length
      res.json({
        window: windowParam,
        generatedAt: now,
        metrics: {
          solved: solvedKeys.size,
          submissions: totalSubs,
          acceptedSubmissions,
          successRate: totalSubs > 0 ? Math.round((acceptedSubmissions / totalSubs) * 100) : 0,
          gameCount: gamesSet.size,
          courseCount: Number(courseRow?.cnt ?? 0),
          activeDays: activeDaySet.size,
        },
        dimensions,
        trend,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/users/:id/activity', async (req, res, next) => {
    try {
      const { user, error } = await resolveUser(req.params.id, req.user)
      if (error) return res.status(error.status).json(error)

      const from = String(req.query.from || '')
      const to = String(req.query.to || '9999-12-31')

      const [subs] = await pool.execute(
        'SELECT source_type, submitted_at FROM submissions WHERE user_id = ?',
        [user.id]
      )
      const [chapters] = await pool.execute(
        'SELECT opened_at, completed_at FROM chapter_progress WHERE user_id = ?',
        [user.id]
      )
      const [checkins] = await pool.execute(
        'SELECT checkin_date FROM training_checkins WHERE user_id = ?',
        [user.id]
      )

      const byDate = new Map()
      const ensure = (date) => {
        if (!byDate.has(date)) {
          byDate.set(date, { date, ctf: 0, training: 0, theory: 0, awdp: 0, penetration: 0, total: 0 })
        }
        return byDate.get(date)
      }

      for (const s of subs) {
        const d = formatUtc8Date(s.submitted_at)
        const item = ensure(d)
        if (s.source_type === 'Training') item.training += 1
        else item.ctf += 1
        item.total += 1
      }
      for (const ch of chapters) {
        const d = formatUtc8Date(ch.completed_at || ch.opened_at)
        const item = ensure(d)
        item.training += 1
        item.total += 1
      }
      for (const ck of checkins) {
        const item = ensure(ck.checkin_date)
        item.training += 1
        item.total += 1
      }

      const points = Array.from(byDate.values())
        .filter((p) => p.date >= from && p.date <= to)
        .sort((a, b) => a.date.localeCompare(b.date))

      return res.json(points)
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/users/:id/history', async (req, res, next) => {
    try {
      const { user, error } = await resolveUser(req.params.id, req.user)
      if (error) return res.status(error.status).json(error)

      const type = String(req.query.type || 'all')
      const cursor = Number(req.query.cursor || 0)
      const count = Number(req.query.count || 20)
      if (!Number.isSafeInteger(cursor) || cursor < 0 || !Number.isSafeInteger(count) || count < 1 || count > 100) {
        return res.status(400).json({ title: '无效的分页参数。', status: 400 })
      }

      const [subs] = await pool.execute(
        `SELECT s.id, s.source_type, s.game_id, s.challenge_id, s.exercise_id, s.answer_result, s.submitted_at,
                gc.title AS challenge_title, g.title AS game_title, ex.title AS exercise_title
         FROM submissions s
         LEFT JOIN game_challenges gc ON gc.id = s.challenge_id
         LEFT JOIN games g ON g.id = s.game_id
         LEFT JOIN exercises ex ON ex.id = s.exercise_id
         WHERE s.user_id = ?
         ORDER BY s.submitted_at DESC
         LIMIT 200`,
        [user.id]
      )
      const [chapters] = await pool.execute(
        `SELECT cp.chapter_id, cp.course_id, cp.progress_status, cp.opened_at, cp.completed_at,
                ch.title AS chapter_title, c.title AS course_title
         FROM chapter_progress cp
         JOIN course_chapters ch ON ch.id = cp.chapter_id
         JOIN courses c ON c.id = cp.course_id
         WHERE cp.user_id = ?
         ORDER BY COALESCE(cp.completed_at, cp.opened_at) DESC
         LIMIT 100`,
        [user.id]
      )

      const records = []
      for (const s of subs) {
        const recordType = s.source_type === 'Game' ? 'ctf' : s.source_type === 'Training' ? 'training' : 'practice'
        records.push({
          id: `sub-${s.id}`,
          type: recordType,
          occurredAt: Number(s.submitted_at),
          title: s.challenge_title || s.exercise_title || '题目提交',
          summary: `${s.game_title || (s.source_type === 'Exercise' ? '自主练习' : '课程实操')} · ${s.answer_result === 'Accepted' ? '已攻克' : '答案错误'}`,
          route: s.game_id
            ? `/games/${s.game_id}/challenges`
            : s.exercise_id
              ? `/practice/challenge/${s.exercise_id}`
              : null,
        })
      }
      for (const ch of chapters) {
        records.push({
          id: `chapter-${ch.chapter_id}`,
          type: 'training',
          occurredAt: Number(ch.completed_at || ch.opened_at),
          title: ch.chapter_title,
          summary: `${ch.course_title} · ${ch.progress_status === 'Completed' ? '已完成章节' : '学习中'}`,
          route: `/training/courses/${ch.course_id}/chapters/${ch.chapter_id}`,
        })
      }

      const filtered = records
        .filter((item) => type === 'all' || item.type === type)
        .sort((a, b) => b.occurredAt - a.occurredAt)

      const items = filtered.slice(cursor, cursor + count)
      const nextCursor = cursor + count < filtered.length ? String(cursor + count) : null
      return res.json({ items, nextCursor })
    } catch (error) {
      return next(error)
    }
  })

  return router
}
