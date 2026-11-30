import { questions, tracks } from './demo-seed-content.mjs'
import { courseCover } from './demo-seed-covers.mjs'

const base = '/api/training/courses'
const day = 86400000
const chinaDate = (time) => new Date(time + 8 * 3600000).toISOString().slice(0, 10)
const fail = (message, status) => Response.json({ title: message }, { status })
const emptySheet = () => ({
  status: 'Draft',
  attemptNumber: 1,
  updatedAt: null,
  submittedAt: null,
  answers: [],
  score: null,
  passed: null,
})

function buildTrack(track, index, id, profile, state) {
  const enrolled = state.enrollments.has(index) ? state.enrollments.get(index) : index < 3
  const canLearn = !!profile && enrolled
  const sheet = state.sheet
  const courseCreated = state.start - (115 - index * 9) * day
  const chapters = track.chapters.map(([title, heading, text, prompt], position) => {
    const chapterId = index * 100 + position + 1
    const complete = canLearn && state.completed.has(chapterId)
    const inProgress = canLearn && !complete && state.opened.has(chapterId)
    return {
      id: chapterId,
      courseId: id,
      title,
      order: position + 1,
      summary: heading,
      content: canLearn ? '## ' + heading + '\n\n' + text + '\n\n### 观察与记录\n\n' + prompt : '',
      contentType: 'Markdown',
      videoProvider: 'None',
      isPublished: true,
      challenges: [],
      completionPolicy: {
        requireContentRead: true,
        requireAllRequiredChallenges: true,
        requiredChallengeCount: 0,
        theoryPassRate: 60,
      },
      progressStatus: complete ? 'Completed' : inProgress ? 'Learning' : 'NotStarted',
      readPercent: complete ? 100 : 0,
      completedAt: complete ? state.completed.get(chapterId) : null,
      theoryPaper:
        index === 0 && position === 1
          ? {
              id: 1,
              chapterId,
              courseId: id,
              title: '会话记录核对 · 章节测验',
              questionCount: questions.length,
              totalScore: 15,
              passRate: 60,
              isPublished: true,
              allowRetake: true,
              showCorrectAnswerAfterSubmit: true,
              status: canLearn ? sheet.status : null,
              score: canLearn ? sheet.score : null,
              passed: canLearn ? sheet.passed : null,
              attemptNumber: canLearn ? sheet.attemptNumber : null,
            }
          : null,
    }
  })
  const count = chapters.filter((ch) => ch.progressStatus === 'Completed').length
  const recent = state.recent.get(index)
  return {
    id,
    title: track.title,
    slug: 'demo-track-' + index,
    coverUrl: base + '/' + id + '/cover.svg',
    summary: track.summary,
    tags: track.tags,
    description:
      '## 研习目标\n\n' +
      track.summary +
      '\n\n## 本课材料\n\n' +
      track.chapters.map(([title], i) => i + 1 + '. ' + title).join('\n') +
      '\n\n配套 CSV 保留了教学样本的原始记录，供逐项比对。',
    status: 'Published',
    enrollmentPolicy: 'AutoApprove',
    enrollmentStatus: profile && enrolled ? 'Approved' : null,
    canLearn,
    canEdit: false,
    canManageTeachers: false,
    canManageEnrollments: false,
    canDelete: false,
    chapterCount: chapters.length,
    resourceCount: 1,
    completedChapterCount: count,
    totalChapterCount: chapters.length,
    progressStatus: count === chapters.length ? 'Completed' : canLearn && recent ? 'Learning' : 'NotStarted',
    createdAt: courseCreated,
    updatedAt: state.start - (3 + index) * day,
    lastStudiedAt: canLearn ? recent : null,
    teachers: [
      {
        realName: track.teacher,
        userName: track.teacher,
        role: 'Owner',
      },
    ],
    chapters,
    resources: canLearn
      ? [
          {
            id: 1,
            courseId: id,
            title: track.chapters[0][1] + ' · 原始记录',
            description: track.summary,
            type: 'File',
            fileName: track.filename,
            fileSize: Buffer.byteLength(track.csv),
            downloadUrl: base + '/' + id + '/resources/1/download',
            isVisible: true,
            order: 1,
            createdAt: courseCreated,
          },
        ]
      : [],
    challenges: [],
  }
}

function initialState() {
  const start = Date.now()
  return {
    start,
    reserved: new Set(),
    completed: new Map([
      [1, start - 3 * day],
      [201, start - 30 * day],
      [202, start - 25 * day],
      [203, start - 21 * day],
    ]),
    opened: new Set([2]),
    recent: new Map([
      [0, start - day],
      [2, start - 21 * day],
    ]),
    enrollments: new Map(),
    checkIns: new Map(),
    sheet: emptySheet(),
  }
}

function hasActivityHistory(activity) {
  return (
    activity.filter((item) => item.checkedIn || item.studyActions || item.acceptedChallenges || item.completedChapters)
      .length >= 16
  )
}

function personalOverview(upstream, all, state, includeCourses) {
  const now = Date.now()
  const today = chinaDate(now)
  const entries = new Map((upstream.activity || []).map((item) => [item.date, item]))
  const knownIns = new Map((upstream.checkIns || []).map((item) => [item.date, item]))
  const someHistory = hasActivityHistory(upstream.activity || [])
  const completedDays = new Map()
  if (includeCourses)
    for (const time of state.completed.values()) {
      const date = chinaDate(time)
      completedDays.set(date, (completedDays.get(date) || 0) + 1)
    }
  const joined = all.filter((c) => c.canLearn)
  const total = joined.reduce((n, c) => n + (c.totalChapterCount ?? c.chapterCount ?? 0), 0)
  const completed = joined.reduce((n, c) => n + (c.completedChapterCount ?? 0), 0)
  const activity = Array.from({ length: 122 }, (_, i) => {
    const date = chinaDate(now - (121 - i) * day)
    const old = entries.get(date) || {}
    // Stable date-based samples: past days do not shuffle when the calendar rolls over.
    const serial = Math.floor(Date.parse(date) / day)
    const cycle = (serial * 11 + Math.floor(serial / 9) * 5) % 23
    const sample = !someHistory && date < today && cycle < 14
    const n = sample ? (cycle === 13 ? 12 : (cycle % 7) + 1) : 0
    return {
      date,
      checkedIn:
        !!old.checkedIn ||
        knownIns.has(date) ||
        (date === today && !!upstream.checkedInToday) ||
        (sample && cycle % 4 !== 0) ||
        state.checkIns.has(date),
      studyActions: (old.studyActions || 0) + n,
      completedChapters: (old.completedChapters || 0) + (completedDays.get(date) || 0),
      acceptedChallenges: old.acceptedChallenges || 0,
    }
  })
  const checkIns = activity
    .filter((item) => item.checkedIn)
    .map(({ date }) => ({
      date,
      checkedAt: knownIns.get(date)?.checkedAt ?? state.checkIns.get(date) ?? Date.parse(date + 'T00:00:00+08:00'),
      isToday: date === today,
    }))
  let streak = 0
  for (const point of activity.slice().reverse()) {
    if (!point.checkedIn && point.date === today) continue
    if (!point.checkedIn) break
    streak++
  }
  return {
    ...upstream,
    visibleCourseCount: all.length,
    joinedCourseCount: joined.length,
    completedCourseCount: joined.filter((c) => c.progressStatus === 'Completed').length,
    averageProgress: total ? Math.round((100 * completed) / total) : 0,
    totalChapterCount: total,
    completedChapterCount: completed,
    activity,
    checkedInToday: !!activity.at(-1).checkedIn,
    checkIns: [...(upstream.checkIns || []).filter((row) => row.date < activity[0].date), ...checkIns],
    checkInDays: Math.max(checkIns.length, upstream.checkInDays || 0),
    currentCheckInStreak: streak,
  }
}

function readAnswers(input) {
  if (!Array.isArray(input?.answers)) return null
  const answers = []
  for (const entry of input.answers) {
    const q = questions.find((row) => row.id === entry?.paperQuestionId)
    const selected = entry?.selectedIndexes
    if (
      !q ||
      answers.some((a) => a.paperQuestionId === q.id) ||
      !Array.isArray(selected) ||
      selected.some((i) => !Number.isInteger(i) || i < 0 || i >= q.options.length) ||
      new Set(selected).size !== selected.length ||
      (q.type !== 'MultipleChoice' && selected.length > 1)
    )
      return null
    answers.push({ paperQuestionId: q.id, selectedIndexes: [...selected].sort((a, b) => a - b) })
  }
  return answers
}

function exam(course, chapter, sheet) {
  const submitted = sheet.status === 'Submitted'
  return {
    ...chapter.theoryPaper,
    ...sheet,
    courseId: course.id,
    chapterId: chapter.id,
    paperId: 1,
    description: '对照请求回执，核对 Cookie 的作用与身份判断。共三题，可在交卷前保存草稿。',
    questions: questions.map(({ answerIndexes, ...q }, i) => ({
      ...q,
      order: i + 1,
      score: 5,
      ...(submitted ? { answerIndexes } : {}),
    })),
  }
}

export function createTrainingSeeds() {
  const users = new Map()
  return async function training({ url, method, profile, read, json, body }) {
    const path = url.pathname.replace(/\/$/, '')
    const adminBase = '/api/admin/training/courses'
    const isAdmin = path === adminBase || path.startsWith(adminBase + '/')
    if (!isAdmin && path !== base && !path.startsWith(base + '/')) return null
    const list = await read(base)
    // Unauthenticated readers may browse the public sample descriptions only.
    if (!list.ok && !(list.status === 401 && !profile)) return list
    const real = list.ok ? await list.json() : []
    if (!Array.isArray(real)) return fail('培训目录格式异常。', 502)
    const user = profile?.userId || 'public'
    if (!users.has(user)) users.set(user, initialState())
    const state = users.get(user)
    const used = new Set(real.map((row) => row.id))
    const prefix = isAdmin ? adminBase : base
    const parts = path.slice(prefix.length).split('/').filter(Boolean)
    const requestedId = Number(parts[0])
    const courses = (real.length < 4 ? tracks : []).map((track, i) => {
      let id = 881001 + i
      while (used.has(id)) id += tracks.length
      used.add(id)
      state.reserved.add(id)
      return buildTrack(track, i, id, profile, state)
    })
    // The number-one bookmark is an alias only after an authorized list read confirms an empty upstream.
    const courseId = list.ok && !real.length && requestedId === 1 ? courses[0].id : requestedId
    if (state.reserved.has(requestedId) && !used.has(requestedId)) return fail('此演示入口已收起。', 410)
    if (isAdmin) return courses.some((c) => c.id === courseId) ? fail('本地演示课程作为只读教学材料提供。', 403) : null
    if (!parts.length && method === 'GET') {
      return json([...courses.map(({ chapters, resources, challenges, ...c }) => c), ...real])
    }
    if (!isAdmin && ((parts[0] === 'overview' && method === 'GET') || (parts[0] === 'check-in' && method === 'POST'))) {
      if (!profile) return fail('请先登录查看个人足迹。', 401)
      const stats = await read(base + '/overview')
      if (!stats.ok && stats.status !== 404) return stats
      const saved = stats.ok ? await stats.json() : {}
      if (!courses.length && hasActivityHistory(saved.activity || [])) return method === 'GET' ? json(saved) : null
      if (method === 'POST') state.checkIns.set(chinaDate(Date.now()), Date.now())
      return json(personalOverview(saved, [...real, ...courses], state, courses.length > 0))
    }
    const index = courses.findIndex((c) => c.id === courseId)
    if (index < 0) return null
    const c = courses[index]
    const section = parts[1]
    if (!section && method === 'GET') return json(c)
    if (section === 'cover.svg' && method === 'GET') return courseCover(index)
    if (!profile) return fail('请先登录参加课程。', 401)
    if (section === 'enroll' && ['POST', 'DELETE'].includes(method)) {
      state.enrollments.set(index, method === 'POST')
      return json({})
    }
    if (!c.canLearn) return fail('请先报名参加课程。', 403)
    if (section === 'resources' && parts[2] === '1' && parts[3] === 'download' && method === 'GET') {
      const track = tracks[index]
      return new Response(track.csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="' + track.filename + '"',
        },
      })
    }
    const ch = c.chapters.find((row) => row.id === Number(parts[2]))
    if (section !== 'chapters' || !ch) return fail('演示课程没有此资源。', 404)
    if (parts.length === 3 && method === 'GET') {
      state.opened.add(ch.id)
      state.recent.set(index, Date.now())
      return json({ ...ch, progressStatus: state.completed.has(ch.id) ? 'Completed' : 'Learning' })
    }
    if (parts[3] === 'complete' && method === 'POST') {
      if (ch.theoryPaper && !state.sheet.passed) return fail('请先通过本章测验。', 400)
      if (!state.completed.has(ch.id)) {
        state.completed.set(ch.id, Date.now())
      }
      return json({ ...ch, progressStatus: 'Completed', readPercent: 100, completedAt: state.completed.get(ch.id) })
    }
    if (parts[3] !== 'theory' || !ch.theoryPaper) return fail('此章节没有这项活动。', 404)
    if (parts.length === 4 && method === 'GET') return json(exam(c, ch, state.sheet))
    if (parts[4] === 'retry' && method === 'POST') {
      if (state.sheet.status !== 'Submitted') return fail('当前答卷尚未提交。', 409)
      state.sheet = { ...emptySheet(), attemptNumber: state.sheet.attemptNumber + 1 }
    } else if ((method === 'PUT' && parts[4] === 'draft') || (method === 'POST' && parts[4] === 'submit')) {
      const answers = readAnswers(await body())
      if (!answers) return fail('答案格式或选项编号无效。', 400)
      if (state.sheet.status === 'Submitted') return fail('本次答卷已经提交。', 409)
      Object.assign(state.sheet, { answers, updatedAt: Date.now() })
      if (parts[4] === 'submit') {
        const correct = questions.filter((q) =>
          answers.some((a) => a.paperQuestionId === q.id && a.selectedIndexes.join(',') === q.answerIndexes.join(','))
        ).length
        Object.assign(state.sheet, {
          status: 'Submitted',
          score: correct * 5,
          passed: correct * 100 >= questions.length * 60,
          submittedAt: Date.now(),
        })
      }
    } else return fail('不支持的试卷操作。', 405)
    return json(exam(c, ch, state.sheet))
  }
}
