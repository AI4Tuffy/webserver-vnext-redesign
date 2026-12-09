import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.mjs'
import { normalizeFlag, parseJson } from '../security.mjs'

const EMPTY_FLAG_CONTEXT = {
  closeTime: null,
  instanceEntry: null,
  instanceEntryStatus: null,
  instanceEntryReadyAt: null,
  instanceEntryError: null,
  url: null,
  fileSize: null,
}

async function loadExerciseList(pool, userId) {
  const [rows] = await pool.execute(
    'SELECT * FROM exercises WHERE is_enabled = 1 ORDER BY id ASC'
  )
  const [globalStats] = await pool.execute(
    `SELECT exercise_id,
            COUNT(*) AS sub_cnt,
            COUNT(DISTINCT CASE WHEN answer_result = 'Accepted' THEN user_id END) AS acc_cnt
     FROM submissions
     WHERE exercise_id IS NOT NULL
     GROUP BY exercise_id`
  )
  const [userStats] = await pool.execute(
    `SELECT exercise_id,
            COUNT(*) AS sub_cnt,
            SUM(CASE WHEN answer_result = 'Accepted' THEN 1 ELSE 0 END) AS acc_cnt
     FROM submissions
     WHERE exercise_id IS NOT NULL AND user_id = ?
     GROUP BY exercise_id`,
    [userId]
  )

  const globalMap = new Map(globalStats.map((r) => [Number(r.exercise_id), r]))
  const userMap = new Map(userStats.map((r) => [Number(r.exercise_id), r]))

  return rows.map((e) => {
    const id = Number(e.id)
    const g = globalMap.get(id)
    const u = userMap.get(id)
    const userAccepted = Number(u?.acc_cnt ?? 0)
    const solved = userAccepted > 0
    return {
      id,
      title: e.title,
      difficulty: e.difficulty,
      category: e.category,
      tags: parseJson(e.tags_json, []),
      credit: Boolean(e.credit),
      type: e.challenge_type,
      isEnabled: Boolean(e.is_enabled),
      acceptedCount: Number(e.base_accepted_count) + Number(g?.acc_cnt ?? 0),
      submissionCount: Number(e.base_submission_count) + Number(g?.sub_cnt ?? 0),
      solved,
      userAcceptedCount: solved ? 1 : 0,
      userSubmissionCount: Number(u?.sub_cnt ?? 0),
      poolSource: 'Exercise',
      _raw: e,
    }
  })
}

function stripRaw({ _raw, ...dto }) {
  return dto
}

export function createExercisesRouter(pool, config) {
  const router = Router()

  router.get('/api/exercise', requireAuth, async (req, res, next) => {
    try {
      const list = await loadExerciseList(pool, req.user.id)
      res.json(list.map(stripRaw))
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/exercise/page', requireAuth, async (req, res, next) => {
    try {
      const allList = await loadExerciseList(pool, req.user.id)
      const q = (name) => req.query[name] ?? req.query[name.toLowerCase()]
      const toArray = (plural, singular) => {
        const vals = []
        for (const key of [plural, plural.toLowerCase(), singular, singular.toLowerCase()]) {
          const v = req.query[key]
          if (Array.isArray(v)) vals.push(...v.map(String))
          else if (v !== undefined && v !== '') vals.push(String(v))
        }
        return vals
      }

      const page = Math.max(1, Number(q('Page') ?? 1))
      const pageSize = Math.max(1, Math.min(100, Number(q('PageSize') ?? 20)))
      const categories = toArray('Categories', 'Category')
      const difficulties = toArray('Difficulties', 'Difficulty')
      const tagsFilter = toArray('Tags', 'Tag')
      const search = String(q('Search') ?? '').trim().toLowerCase()
      const solvedParam = q('Solved')

      const filtered = allList.filter((e) => {
        if (categories.length && !categories.includes(e.category)) return false
        if (difficulties.length && !difficulties.includes(e.difficulty)) return false
        if (tagsFilter.length && !tagsFilter.some((t) => e.tags.includes(t))) return false
        if (solvedParam === 'true' && !e.solved) return false
        if (solvedParam === 'false' && e.solved) return false
        if (search && !e.title.toLowerCase().includes(search) && !e.tags.some((t) => t.toLowerCase().includes(search))) {
          return false
        }
        return true
      })

      const start = (page - 1) * pageSize
      const items = filtered.slice(start, start + pageSize).map(stripRaw)
      const tags = [...new Set(allList.flatMap((e) => e.tags))]

      res.json({
        items,
        total: filtered.length,
        page,
        pageSize,
        enabledCount: allList.length,
        containerCount: 0,
        tags,
      })
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/exercise/:id/attachments/:fileName', requireAuth, async (req, res, next) => {
    try {
      const id = Number(req.params.id)
      const [rows] = await pool.execute('SELECT attachment_file FROM exercises WHERE id = ? LIMIT 1', [id])
      const expectedFile = rows[0]?.attachment_file
      const requestedFile = basename(String(req.params.fileName || ''))
      if (!expectedFile || requestedFile !== expectedFile) {
        return res.status(404).json({ title: '附件不存在。', status: 404 })
      }
      const fullPath = join(config.attachmentsDir, expectedFile)
      if (!existsSync(fullPath)) {
        return res.status(404).json({ title: '附件文件缺失。', status: 404 })
      }
      res.setHeader('Cache-Control', 'private, no-store')
      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="${expectedFile}"`)
      return res.send(readFileSync(fullPath))
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/exercise/:id', requireAuth, async (req, res, next) => {
    try {
      const id = Number(req.params.id)
      const list = await loadExerciseList(pool, req.user.id)
      const item = list.find((e) => e.id === id)
      if (!item) return res.status(404).json({ title: '练习题不存在。', status: 404 })

      const raw = item._raw
      let context = { ...EMPTY_FLAG_CONTEXT }
      if (raw.attachment_file) {
        const fullPath = join(config.attachmentsDir, raw.attachment_file)
        if (existsSync(fullPath)) {
          context = {
            ...EMPTY_FLAG_CONTEXT,
            url: `/api/exercise/${id}/attachments/${encodeURIComponent(raw.attachment_file)}`,
            fileSize: statSync(fullPath).size,
          }
        }
      }

      const dto = stripRaw(item)
      return res.json({
        ...dto,
        content: raw.content,
        hints: parseJson(raw.hints_json, []),
        flags: [
          {
            id,
            orderIndex: 1,
            description: null,
            customName: null,
            answerType: 'Text',
            attachmentUrl: null,
            attachmentFileSize: null,
          },
        ],
        solvedFlagIds: item.solved ? [id] : [],
        attempts: item.userSubmissionCount,
        limit: null,
        queue: null,
        context,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/exercise/:id/flag', requireAuth, async (req, res, next) => {
    try {
      const id = Number(req.params.id)
      const submittedFlag = String(req.body?.flag ?? '').trim()
      if (!submittedFlag) {
        return res.status(400).json({ title: '请输入答案后再提交。', status: 400 })
      }

      const [rows] = await pool.execute('SELECT id, flag_answer FROM exercises WHERE id = ? AND is_enabled = 1 LIMIT 1', [id])
      if (rows.length === 0) return res.status(404).json({ title: '练习题不存在。', status: 404 })

      const isCorrect = normalizeFlag(submittedFlag) === normalizeFlag(rows[0].flag_answer)
      const status = isCorrect ? 'Accepted' : 'WrongAnswer'

      await pool.execute(
        `INSERT INTO submissions
           (source_type, exercise_id, user_id, submitted_flag, answer_result, blood_type, awarded_score, submitted_at)
         VALUES ('Exercise', ?, ?, ?, ?, 'Normal', 0, ?)`,
        [id, req.user.id, submittedFlag, status, Date.now()]
      )

      return res.json({ status, flagId: id })
    } catch (error) {
      return next(error)
    }
  })

  return router
}
