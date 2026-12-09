import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.mjs'
import { formatUtc8Date, normalizeFlag, parseJson } from '../security.mjs'

const EMPTY_FLAG_CONTEXT = {
  closeTime: null,
  instanceEntry: null,
  instanceEntryStatus: null,
  instanceEntryReadyAt: null,
  instanceEntryError: null,
  url: null,
  fileSize: null,
}

async function buildCourseView(pool, config, courseRow, userId) {
  const courseId = Number(courseRow.id)
  const [chapters] = await pool.execute(
    'SELECT * FROM course_chapters WHERE course_id = ? AND is_published = 1 ORDER BY sort_order ASC, id ASC',
    [courseId]
  )
  const [resources] = await pool.execute(
    'SELECT * FROM course_resources WHERE course_id = ? AND is_visible = 1 ORDER BY sort_order ASC, id ASC',
    [courseId]
  )
  const [labs] = await pool.execute(
    `SELECT cc.id, cc.chapter_id, cc.exercise_id, cc.sort_order, cc.is_required,
            e.title, e.category, e.challenge_type, e.attachment_file
     FROM course_challenges cc
     JOIN exercises e ON e.id = cc.exercise_id
     WHERE cc.course_id = ?
     ORDER BY cc.sort_order ASC, cc.id ASC`,
    [courseId]
  )

  let enrolled = false
  const progressMap = new Map()
  const solvedExerciseIds = new Set()

  if (userId) {
    const [enr] = await pool.execute(
      "SELECT status FROM course_enrollments WHERE course_id = ? AND user_id = ? AND status = 'Approved' LIMIT 1",
      [courseId, userId]
    )
    enrolled = enr.length > 0

    if (enrolled) {
      const [progRows] = await pool.execute(
        'SELECT chapter_id, progress_status, read_percent, opened_at, completed_at FROM chapter_progress WHERE course_id = ? AND user_id = ?',
        [courseId, userId]
      )
      for (const p of progRows) progressMap.set(Number(p.chapter_id), p)

      if (labs.length > 0) {
        const exIds = labs.map((l) => l.exercise_id)
        const placeholders = exIds.map(() => '?').join(',')
        const [solvedRows] = await pool.execute(
          `SELECT DISTINCT exercise_id FROM submissions
           WHERE user_id = ? AND answer_result = 'Accepted' AND exercise_id IN (${placeholders})`,
          [userId, ...exIds]
        )
        for (const s of solvedRows) solvedExerciseIds.add(Number(s.exercise_id))
      }
    }
  }

  const canLearn = Boolean(userId && enrolled)
  let lastStudiedAt = null
  let completedChapterCount = 0

  const chapterDtos = chapters.map((ch) => {
    const chId = Number(ch.id)
    const prog = progressMap.get(chId)
    if (prog?.opened_at) {
      lastStudiedAt = Math.max(lastStudiedAt ?? 0, Number(prog.opened_at))
    }
    const status = canLearn ? prog?.progress_status ?? 'NotStarted' : 'NotStarted'
    if (status === 'Completed') completedChapterCount += 1

    const chapterLabs = labs.filter((l) => Number(l.chapter_id) === chId)
    return {
      id: chId,
      courseId,
      title: ch.title,
      summary: ch.summary,
      order: Number(ch.sort_order),
      contentType: ch.content_type || 'Markdown',
      content: canLearn ? ch.content : '',
      videoProvider: 'None',
      isPublished: true,
      challenges: canLearn
        ? chapterLabs.map((lab) => ({
            exerciseChallengeId: Number(lab.exercise_id),
            chapterId: chId,
            title: lab.title,
            order: Number(lab.sort_order),
            category: lab.category,
            type: lab.challenge_type,
            environment: 'None',
            isRequired: Boolean(lab.is_required),
            hasAttachment: Boolean(lab.attachment_file),
            attachmentFileName: lab.attachment_file ?? null,
            solved: solvedExerciseIds.has(Number(lab.exercise_id)),
          }))
        : [],
      completionPolicy: {
        requireContentRead: true,
        requireAllRequiredChallenges: true,
        requiredChallengeCount: chapterLabs.filter((l) => Boolean(l.is_required)).length,
        theoryPassRate: 60,
      },
      progressStatus: status,
      readPercent: status === 'Completed' ? 100 : Number(prog?.read_percent ?? 0),
      completedAt: prog?.completed_at ? Number(prog.completed_at) : null,
      theoryPaper: null,
    }
  })

  const resourceDtos = canLearn
    ? resources.map((r) => {
        const fullPath = join(config.attachmentsDir, r.file_name)
        const fileSize = existsSync(fullPath) ? statSync(fullPath).size : 0
        return {
          id: Number(r.id),
          courseId,
          title: r.title,
          description: r.description ?? '',
          type: r.resource_type || 'File',
          fileName: r.file_name,
          fileSize,
          downloadUrl: `/api/training/courses/${courseId}/resources/${r.id}/download`,
          isVisible: true,
          order: Number(r.sort_order),
          createdAt: Number(r.created_at),
        }
      })
    : []

  const progressStatus =
    chapterDtos.length > 0 && completedChapterCount === chapterDtos.length
      ? 'Completed'
      : lastStudiedAt
        ? 'Learning'
        : 'NotStarted'

  return {
    id: courseId,
    title: courseRow.title,
    slug: courseRow.slug,
    coverUrl: null,
    summary: courseRow.summary,
    tags: parseJson(courseRow.tags_json, []),
    description: courseRow.description,
    status: courseRow.status || 'Published',
    enrollmentPolicy: 'AutoApprove',
    enrollmentStatus: canLearn ? 'Approved' : null,
    canLearn,
    canEdit: false,
    canManageTeachers: false,
    canManageEnrollments: false,
    canDelete: false,
    chapterCount: chapterDtos.length,
    resourceCount: resources.length,
    completedChapterCount,
    totalChapterCount: chapterDtos.length,
    progressStatus,
    createdAt: Number(courseRow.created_at),
    updatedAt: Number(courseRow.updated_at),
    lastStudiedAt,
    teachers: [{ realName: courseRow.teacher_name || '研习编辑部', userName: courseRow.teacher_name || '研习编辑部', role: 'Owner' }],
    chapters: chapterDtos,
    resources: resourceDtos,
    challenges: chapterDtos.flatMap((ch) => ch.challenges),
  }
}

async function buildTrainingOverview(pool, userId) {
  const now = Date.now()
  const today = formatUtc8Date(now)

  const [[visibleRow]] = await pool.execute("SELECT COUNT(*) AS cnt FROM courses WHERE status = 'Published'")
  const [[joinedRow]] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM course_enrollments WHERE user_id = ? AND status = 'Approved'",
    [userId]
  )
  const [[totalChRow]] = await pool.execute(
    `SELECT COUNT(*) AS cnt
     FROM course_chapters ch
     JOIN course_enrollments ce ON ce.course_id = ch.course_id AND ce.user_id = ? AND ce.status = 'Approved'
     WHERE ch.is_published = 1`,
    [userId]
  )
  const [[completedChRow]] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM chapter_progress WHERE user_id = ? AND progress_status = 'Completed'",
    [userId]
  )
  const [checkins] = await pool.execute(
    'SELECT checkin_date, checked_at FROM training_checkins WHERE user_id = ? ORDER BY checkin_date ASC',
    [userId]
  )
  const [progressRows] = await pool.execute(
    'SELECT opened_at, completed_at FROM chapter_progress WHERE user_id = ?',
    [userId]
  )

  const checkinDateSet = new Set(checkins.map((c) => c.checkin_date))
  const checkedInToday = checkinDateSet.has(today)

  let streak = 0
  let cursorMs = checkedInToday ? now : now - 86400_000
  while (checkinDateSet.has(formatUtc8Date(cursorMs))) {
    streak += 1
    cursorMs -= 86400_000
  }

  const actionsByDate = new Map()
  for (const p of progressRows) {
    const d = formatUtc8Date(p.completed_at || p.opened_at)
    actionsByDate.set(d, (actionsByDate.get(d) ?? 0) + 1)
  }

  const activity = []
  for (let i = 119; i >= 0; i -= 1) {
    const d = formatUtc8Date(now - i * 86400_000)
    const checkedIn = checkinDateSet.has(d)
    const studyActions = (actionsByDate.get(d) ?? 0) + (checkedIn ? 1 : 0)
    activity.push({ date: d, checkedIn, studyActions })
  }

  const totalChapters = Number(totalChRow?.cnt ?? 0)
  const completedChapters = Number(completedChRow?.cnt ?? 0)

  return {
    visibleCourseCount: Number(visibleRow?.cnt ?? 0),
    joinedCourseCount: Number(joinedRow?.cnt ?? 0),
    completedCourseCount: 0,
    averageProgress: totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0,
    completedChapterCount: completedChapters,
    totalChapterCount: totalChapters,
    ctfSolvedChallenges: 0,
    ctfTotalChallenges: 0,
    theoryPassedAssessments: 0,
    theoryTotalAssessments: 0,
    checkInDays: checkins.length,
    currentCheckInStreak: streak,
    checkedInToday,
    checkIns: checkins.map((c) => ({
      date: c.checkin_date,
      checkedAt: Number(c.checked_at),
      isToday: c.checkin_date === today,
    })),
    activity,
  }
}

export function createTrainingRouter(pool, config) {
  const router = Router()

  router.get('/api/training/courses', async (req, res, next) => {
    try {
      const [rows] = await pool.execute("SELECT * FROM courses WHERE status = 'Published' ORDER BY id ASC")
      const views = await Promise.all(rows.map((row) => buildCourseView(pool, config, row, req.user?.id)))
      res.json(
        views.map(({ chapters, resources, challenges, ...summary }) => summary)
      )
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/training/courses/overview', requireAuth, async (req, res, next) => {
    try {
      const overview = await buildTrainingOverview(pool, req.user.id)
      res.json(overview)
    } catch (error) {
      next(error)
    }
  })

  router.post('/api/training/courses/check-in', requireAuth, async (req, res, next) => {
    try {
      const now = Date.now()
      const today = formatUtc8Date(now)
      await pool.execute(
        'INSERT IGNORE INTO training_checkins (user_id, checkin_date, checked_at) VALUES (?, ?, ?)',
        [req.user.id, today, now]
      )
      const overview = await buildTrainingOverview(pool, req.user.id)
      res.json(overview)
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/training/courses/:courseId', async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const [rows] = await pool.execute('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId])
      if (rows.length === 0) return res.status(404).json({ title: '课程不存在。', status: 404 })
      const view = await buildCourseView(pool, config, rows[0], req.user?.id)
      return res.json(view)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/training/courses/:courseId/enroll', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const [rows] = await pool.execute('SELECT id FROM courses WHERE id = ? LIMIT 1', [courseId])
      if (rows.length === 0) return res.status(404).json({ title: '课程不存在。', status: 404 })

      const now = Date.now()
      const reason = String(req.body?.applyReason ?? '').trim().slice(0, 255) || null
      await pool.execute(
        `INSERT INTO course_enrollments (course_id, user_id, status, apply_reason, enrolled_at, updated_at)
         VALUES (?, ?, 'Approved', ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = 'Approved', updated_at = VALUES(updated_at)`,
        [courseId, req.user.id, reason, now, now]
      )
      return res.json({
        courseId,
        userId: req.user.id,
        userName: req.user.user_name,
        status: 'Approved',
        applyReason: reason,
        requestedAt: now,
        reviewedAt: now,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/api/training/courses/:courseId/enroll', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      await pool.execute('DELETE FROM course_enrollments WHERE course_id = ? AND user_id = ?', [courseId, req.user.id])
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/training/courses/:courseId/resources/:resourceId/download', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const resourceId = Number(req.params.resourceId)
      const [enr] = await pool.execute(
        "SELECT 1 FROM course_enrollments WHERE course_id = ? AND user_id = ? AND status = 'Approved' LIMIT 1",
        [courseId, req.user.id]
      )
      if (enr.length === 0) return res.status(403).json({ title: '请先报名参加课程。', status: 403 })

      const [rows] = await pool.execute(
        'SELECT file_name FROM course_resources WHERE id = ? AND course_id = ? LIMIT 1',
        [resourceId, courseId]
      )
      if (rows.length === 0) return res.status(404).json({ title: '课程资源不存在。', status: 404 })
      const fullPath = join(config.attachmentsDir, rows[0].file_name)
      if (!existsSync(fullPath)) return res.status(404).json({ title: '资源文件缺失。', status: 404 })

      res.setHeader('Cache-Control', 'private, no-store')
      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="${rows[0].file_name}"`)
      return res.send(readFileSync(fullPath))
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/training/courses/:courseId/chapters/:chapterId', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const chapterId = Number(req.params.chapterId)
      const [courseRows] = await pool.execute('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId])
      if (courseRows.length === 0) return res.status(404).json({ title: '课程不存在。', status: 404 })

      const [enr] = await pool.execute(
        "SELECT 1 FROM course_enrollments WHERE course_id = ? AND user_id = ? AND status = 'Approved' LIMIT 1",
        [courseId, req.user.id]
      )
      if (enr.length === 0) return res.status(403).json({ title: '请先报名参加课程。', status: 403 })

      const now = Date.now()
      await pool.execute(
        `INSERT INTO chapter_progress (chapter_id, user_id, course_id, progress_status, read_percent, opened_at)
         VALUES (?, ?, ?, 'Learning', 30, ?)
         ON DUPLICATE KEY UPDATE opened_at = VALUES(opened_at)`,
        [chapterId, req.user.id, courseId, now]
      )

      const view = await buildCourseView(pool, config, courseRows[0], req.user.id)
      const chapter = view.chapters.find((ch) => ch.id === chapterId)
      if (!chapter) return res.status(404).json({ title: '章节不存在。', status: 404 })
      return res.json(chapter)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/training/courses/:courseId/chapters/:chapterId/complete', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const chapterId = Number(req.params.chapterId)
      const [courseRows] = await pool.execute('SELECT * FROM courses WHERE id = ? LIMIT 1', [courseId])
      if (courseRows.length === 0) return res.status(404).json({ title: '课程不存在。', status: 404 })

      const view = await buildCourseView(pool, config, courseRows[0], req.user.id)
      const chapter = view.chapters.find((ch) => ch.id === chapterId)
      if (!chapter) return res.status(404).json({ title: '章节不存在。', status: 404 })
      if (chapter.challenges.some((item) => item.isRequired && !item.solved)) {
        return res.status(400).json({ title: '请先完成本章必做实操题。', status: 400 })
      }

      const now = Date.now()
      await pool.execute(
        `INSERT INTO chapter_progress (chapter_id, user_id, course_id, progress_status, read_percent, opened_at, completed_at)
         VALUES (?, ?, ?, 'Completed', 100, ?, ?)
         ON DUPLICATE KEY UPDATE progress_status = 'Completed', read_percent = 100, opened_at = VALUES(opened_at), completed_at = COALESCE(completed_at, VALUES(completed_at))`,
        [chapterId, req.user.id, courseId, now, now]
      )

      return res.json({
        ...chapter,
        progressStatus: 'Completed',
        readPercent: 100,
        completedAt: now,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/training/courses/:courseId/challenges/:challengeId', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const exerciseId = Number(req.params.challengeId)
      const [rows] = await pool.execute(
        `SELECT cc.chapter_id, cc.is_required, e.*
         FROM course_challenges cc
         JOIN exercises e ON e.id = cc.exercise_id
         WHERE cc.course_id = ? AND cc.exercise_id = ?
         LIMIT 1`,
        [courseId, exerciseId]
      )
      if (rows.length === 0) return res.status(404).json({ title: '课程实操题不存在。', status: 404 })
      const row = rows[0]

      const [[stat]] = await pool.execute(
        `SELECT COUNT(*) AS attempts,
                SUM(CASE WHEN answer_result = 'Accepted' THEN 1 ELSE 0 END) AS solved_cnt
         FROM submissions
         WHERE exercise_id = ? AND user_id = ?`,
        [exerciseId, req.user.id]
      )

      let context = { ...EMPTY_FLAG_CONTEXT }
      if (row.attachment_file) {
        const fullPath = join(config.attachmentsDir, row.attachment_file)
        if (existsSync(fullPath)) {
          context = {
            ...EMPTY_FLAG_CONTEXT,
            url: `/api/exercise/${exerciseId}/attachments/${encodeURIComponent(row.attachment_file)}`,
            fileSize: statSync(fullPath).size,
          }
        }
      }

      return res.json({
        exerciseChallengeId: exerciseId,
        id: exerciseId,
        courseId,
        chapterId: Number(row.chapter_id),
        title: row.title,
        category: row.category,
        type: row.challenge_type,
        environment: 'None',
        isRequired: Boolean(row.is_required),
        content: row.content,
        attempts: Number(stat?.attempts ?? 0),
        limit: 0,
        solved: Number(stat?.solved_cnt ?? 0) > 0,
        context,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/api/training/courses/:courseId/challenges/:challengeId/submit', requireAuth, async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId)
      const exerciseId = Number(req.params.challengeId)
      const submittedFlag = String(req.body?.flag ?? '').trim()
      if (!submittedFlag) return res.status(400).json({ title: '请输入答案后再提交。', status: 400 })

      const [rows] = await pool.execute('SELECT flag_answer FROM exercises WHERE id = ? LIMIT 1', [exerciseId])
      if (rows.length === 0) return res.status(404).json({ title: '课程实操题不存在。', status: 404 })

      const isCorrect = normalizeFlag(submittedFlag) === normalizeFlag(rows[0].flag_answer)
      const status = isCorrect ? 'Accepted' : 'WrongAnswer'
      const [insertRes] = await pool.execute(
        `INSERT INTO submissions
           (source_type, exercise_id, course_id, user_id, submitted_flag, answer_result, blood_type, awarded_score, submitted_at)
         VALUES ('Training', ?, ?, ?, ?, ?, 'Normal', 0, ?)`,
        [exerciseId, courseId, req.user.id, submittedFlag, status, Date.now()]
      )

      return res.json({
        submissionId: Number(insertRes.insertId),
        status,
        chapterCompleted: false,
        courseCompleted: false,
      })
    } catch (error) {
      return next(error)
    }
  })

  return router
}
