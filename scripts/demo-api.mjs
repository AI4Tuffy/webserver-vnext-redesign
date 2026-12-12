// 本地内存演示 API。数据来自 scripts/demo-data，只供本机预览，不写盘，进程退出即丢弃。
// 仅接受演示账户 demo-admin（密码 yinyu-demo）。判题未配置：答案提交如实返回 503。
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDemoEvents } from './demo-admin-events.mjs'
import { createDemoDirectory, createDemoPeople, createDemoProfiles, demoBrand } from './demo-admin-people.mjs'
import { createDemoResources, templates } from './demo-admin-resources.mjs'
import { createDemoTeaching, demoPaperSummary, notebookOwner } from './demo-admin-training.mjs'
import { questions, studyDaySample } from './demo-seed-content.mjs'
import { gameNotices, mainTeamId, memberOverview } from './demo-seed-dossier.mjs'
import { createTrainingJournal } from './demo-seed-training.mjs'

const dataDir = join(dirname(fileURLToPath(import.meta.url)), 'demo-data')
const load = (name) => JSON.parse(readFileSync(join(dataDir, name), 'utf8'))
const day = 86400000
const sessionCookie = 'yinyu_demo_session'
export const demoAccount = { userName: 'demo-admin', password: 'yinyu-demo' }

const fail = (status, title) => Response.json({ title }, { status })
const unjudged = () => fail(503, '本地演示未配置判题，答案不会被核对。')

function downloadCsv(bytes, filename) {
  return new Response(bytes, {
    headers: {
      'cache-control': 'private, no-store',
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="' + filename + '"',
    },
  })
}

function gameFixture(source) {
  const id = 1
  const firstSolve = new Map()
  for (const team of source.rankings)
    for (const solve of team.solvedChallenges)
      if (!firstSolve.has(solve.id) || firstSolve.get(solve.id).time > solve.time)
        firstSolve.set(solve.id, { ...solve, team })
  const bloods = (cid) =>
    source.rankings
      .flatMap((team) => team.solvedChallenges.filter((s) => s.id === cid).map((s) => ({ team, s })))
      .sort((a, b) => a.s.time - b.s.time)
      .slice(0, 3)
      .map(({ team, s }) => ({ id: team.id, name: team.name, avatar: null, submitTimeUtc: s.time }))
  const challenges = {}
  const attachments = new Map()
  for (const c of source.challenges) {
    if (c.attachment) attachments.set(c.id, readFileSync(join(dataDir, c.attachment)))
    ;(challenges[c.category] ??= []).push({
      id: c.id,
      title: c.title,
      category: c.category,
      score: c.score,
      solved: source.rankings.filter((t) => t.solvedChallenges.some((s) => s.id === c.id)).length,
      totalFlags: 1,
      deadline: null,
      bloods: bloods(c.id),
      disableBloodBonus: false,
    })
  }
  const items = source.rankings
    .map((team) => {
      const solved = team.solvedChallenges.map((s) => ({ ...s, flagId: s.id, userName: null }))
      return {
        id: team.id,
        name: team.name,
        bio: null,
        divisionId: null,
        avatar: null,
        ctfScore: team.score,
        awdScore: 0,
        pentestScore: 0,
        score: team.score,
        rank: team.rank,
        divisionRank: null,
        lastSubmissionTime: Math.max(0, ...solved.map((s) => s.time)),
        solvedChallenges: solved,
        solvedCount: team.solvedCount,
      }
    })
    .sort((a, b) => a.rank - b.rank)
  const timelines = [
    {
      divisionId: 0,
      teams: items.map((team) => {
        let score = 0
        return {
          id: team.id,
          name: team.name,
          items: [...team.solvedChallenges]
            .sort((a, b) => a.time - b.time)
            .map((s) => ({ time: s.time, score: (score += s.score) })),
        }
      }),
    },
  ]
  const info = {
    id,
    title: source.title,
    summary: source.summary,
    content: '## 赛事说明\n\n' + source.summary,
    hidden: false,
    divisions: [],
    inviteCodeRequired: false,
    writeupRequired: false,
    poster: null,
    limit: 4,
    teamCount: items.length,
    practiceMode: false,
    start: source.start,
    end: source.end,
    gameType: source.gameType,
  }
  const scoreboard = {
    updateTimeUtc: Math.max(source.start, ...items.map((t) => t.lastSubmissionTime)),
    bloodBonus: 0,
    timelines,
    items,
    divisions: [],
    challenges,
    challengeCount: source.challenges.length,
  }
  const ownTeam = items.find((team) => team.id === mainTeamId)
  return { info, scoreboard, ownTeam, source, attachments }
}

function courseFixtures(rows, exercises) {
  return rows.map((course, index) => {
    const id = course.id
    const createdAt = Date.now() - (60 + index * 14) * day
    const resources = course.resources.map((r, i) => {
      const bytes = readFileSync(join(dataDir, r.file))
      return {
        id: i + 1,
        courseId: id,
        title: r.title,
        description: r.description,
        type: r.type,
        fileName: r.file,
        fileSize: bytes.length,
        downloadUrl: '/api/training/courses/' + id + '/resources/' + (i + 1) + '/download',
        isVisible: true,
        order: i + 1,
        createdAt,
        bytes,
      }
    })
    const labs = course.challenges.map((lab) => {
      const exercise =
        exercises.find((e) => e.id === lab.exerciseChallengeId) ?? exercises.find((e) => e.title === lab.title)
      return { ...lab, exercise, chapterId: course.chapters.at(-1).id }
    })
    return { ...course, createdAt, resources, labs }
  })
}

// 这些草稿只在本地管理题库中出现，未发布的题目不会进入公开练习或个人统计。
const exerciseDrafts = [
  {
    id: 101, title: '展柜编号的进位规则', category: 'Misc', difficulty: 'Easy', type: 'StaticAttachment',
    tags: ['进制转换', '校对'], content: '把展柜的八进制编号 127 写成十进制数。',
  },
  {
    id: 102, title: '时区观察台', category: 'Forensics', difficulty: 'Normal', type: 'DynamicContainer',
    tags: ['时间线', '日志阅读'], content: '将观察台上的三组记录换算到同一个时区，按时刻排序。',
  },
  {
    id: 103, title: '点阵字模的行列', category: 'Hardware', difficulty: 'Medium', type: 'StaticContainer',
    tags: ['编码', '点阵'], content: '对照两种扫描顺序，找出点阵字模中唯一不同的像素。',
  },
]

function theoryBank(now) {
  const reading = '数据与图表'
  const timeline = '时间与编码'
  return [
    ...questions.map((item) => ({ ...item, bankName: '会话与身份', tags: ['Web', '会话'] })),
    {
      id: 4, bankName: reading, type: 'SingleChoice', title: '比较不同观测时长的客流',
      content: '两个展厅的记录分别持续 20 分钟和 30 分钟。比较客流强度时应先计算哪项数据？',
      options: ['累计人数', '每分钟平均人数', '记录条数'], answerIndexes: [1], tags: ['单位', '归一化'],
    },
    {
      id: 5, bankName: reading, type: 'MultipleChoice', title: '检查图例和刻度',
      content: '在比较两幅柱状图之前，需要确认哪些信息？',
      options: ['纵轴的单位', '横轴覆盖的时段', '标题的字重'], answerIndexes: [0, 1], tags: ['数据素养', '坐标轴'],
    },
    {
      id: 6, bankName: reading, type: 'TrueFalse', title: '缺失记录与零值',
      content: '采集器断电造成的缺失时段可以直接记为客流量零。', options: ['正确', '错误'], answerIndexes: [1],
      tags: ['缺失值'],
    },
    {
      id: 7, bankName: timeline, type: 'SingleChoice', title: '跨时区的时间线',
      content: '同一天的 09:30（UTC+8）对应哪个 UTC 时间？',
      options: ['01:30', '09:30', '17:30'], answerIndexes: [0], tags: ['时区', '时间线'],
    },
    {
      id: 8, bankName: timeline, type: 'SingleChoice', title: '单色点阵的存储量',
      content: '8 × 8 的点阵中每个像素占一位，不计文件头时需要几个字节？',
      options: ['1', '8', '64'], answerIndexes: [1], tags: ['字节', '点阵'],
    },
    {
      id: 9, bankName: timeline, type: 'MultipleChoice', title: '辨认相等的整数',
      content: '选出和十进制 16 相等的表示。',
      options: ['十六进制 10', '八进制 20', '二进制 1000'], answerIndexes: [0, 1], tags: ['进制转换'],
    },
  ].map((row, index) => ({
    ...row, createdAt: now - (26 - index) * day, updatedAt: now - (11 - index) * day,
  }))
}

function createDemoBanks({ practice, theory }) {
  const rows = [
    ...practice,
    ...exerciseDrafts.map((draft) => ({
      ...draft, credit: false, isEnabled: false, acceptedCount: 0, submissionCount: 0,
      userAcceptedCount: 0, userSubmissionCount: 0, solved: false, poolSource: 'Exercise',
    })),
  ]
  const isContainer = (row) => row.type.endsWith('Container')
  return ({ pathname, searchParams }) => {
    const number = (name, fallback, min, max) => {
      const value = Number(searchParams.get(name) ?? fallback)
      return Number.isSafeInteger(value) ? Math.min(max, Math.max(min, value)) : fallback
    }
    if (pathname === '/api/admin/theory/questions') {
      const keyword = searchParams.get('keyword')?.trim().toLowerCase() || ''
      const results = theory.filter((row) =>
        [row.bankName, row.title, row.content, ...row.tags].some((field) => field.toLowerCase().includes(keyword))
      )
      const skip = number('skip', 0, 0, results.length)
      return Response.json(results.slice(skip, skip + number('count', 5000, 1, 5000)))
    }
    if (pathname === '/api/exercise/manage' || pathname === '/api/exercise/manage/page') {
      const query = searchParams.get('Search')?.trim().toLowerCase() || ''
      const results = rows.filter((row) =>
        [row.title, row.category, row.difficulty, ...row.tags].some((field) => field.toLowerCase().includes(query))
        || String(row.id) === query.replace(/^#/, '')
      )
      const info = results.map(({ content, attachment, ...row }) => row)
      if (!pathname.endsWith('/page')) return Response.json(info)
      const pageSize = number('PageSize', 20, 1, 100)
      const page = number('Page', 1, 1, Math.max(1, Math.ceil(results.length / pageSize)))
      return Response.json({
        page, pageSize, total: results.length, items: info.slice((page - 1) * pageSize, page * pageSize),
        enabledCount: results.filter((row) => row.isEnabled).length,
        containerCount: results.filter(isContainer).length,
        tags: [...new Set(results.flatMap((row) => row.tags))],
      })
    }
    const match = /^\/api\/exercise\/(\d+)\/manage$/.exec(pathname)
    if (!match) return null
    const row = rows.find((item) => item.id === Number(match[1]))
    if (!row) return fail(404, '练习题不存在。')
    const container = isContainer(row)
    return Response.json({
      ...row, hints: [], submissionLimit: 0, environment: container ? 'Docker' : 'None',
      imageTemplateId: container ? 1 : null, containerImage: null, networkMode: container ? 'Isolated' : null,
      cpuCount: container ? 1 : null, storageLimit: container ? 256 : null, memoryLimit: container ? 128 : null,
      exposePort: null, flagTemplate: null, flags: [],
      attachment: { attachmentType: row.attachment ? 'Local' : 'None' },
    })
  }
}

export function createDemoApi({ trainingJournal = createTrainingJournal() } = {}) {
  const practice = load('practice.json').map((row) => ({
    ...row,
    attachmentBytes: row.attachment ? readFileSync(join(dataDir, row.attachment)) : null,
  }))
  const game = gameFixture(load('solve-journal-game.json'))
  const courses = courseFixtures(load('course-notebooks.json'), practice)
  const sessions = new Set()
  const profile = {
    userId: 'd3a0f1e2-0000-4000-8000-00000000d0a1',
    role: 'Admin',
    userName: demoAccount.userName,
    email: null,
    bio: '本地演示账户',
    phone: null,
    realName: '演示管理员',
    stdNumber: null,
    avatar: null,
  }
  const progress = { enrolled: new Set(courses.map((c) => c.id)), completed: new Map(), opened: new Map() }

  const now = Date.now()
  const overview = memberOverview([15, 8, 10, 24, 9, 4, 12, 3], 3, now)
  // The contribution calendar and training overview share the same dated study sessions.
  const today = new Date(now + 8 * 3600000).toISOString().slice(0, 10)
  const trainingActivity = overview.trend.slice(-122).map(({ date }) => ({ date, ...studyDaySample(date, today) }))
  const studyCounts = new Map(trainingActivity.map((point) => [point.date, point.studyActions]))
  const activity = overview.trend.map(({ date, delta }) => {
    const training = studyCounts.get(date) ?? 0
    return { date, ctf: delta, training, theory: 0, awdp: 0, penetration: 0, total: delta + training }
  })
  overview.metrics.activeDays = activity.filter((point) => point.total > 0).length
  const latestCourse = courses[0]
  progress.opened.set(latestCourse.chapters[0].id, now - 25 * 60_000)

  function studyHistory() {
    return courses.flatMap((course) =>
      course.chapters.filter((ch) => progress.opened.has(ch.id)).map((ch) => ({
        id: 'chapter-' + ch.id,
        type: 'training',
        occurredAt: progress.opened.get(ch.id),
        title: ch.title,
        summary: course.title,
        route: '/training/courses/' + course.id + '/chapters/' + ch.id,
        continuable: progress.enrolled.has(course.id) && !progress.completed.has(ch.id),
      }))
    ).sort((left, right) => right.occurredAt - left.occurredAt)
  }

  function courseView(course, signedIn, manage = false) {
    const teacher = notebookOwner(directory, course.id)
    const canLearn = signedIn && progress.enrolled.has(course.id)
    // 退出选课只改变学习权限。授课管理仍需读取教材，访客不能读取正文与资源。
    const canRead = canLearn || (signedIn && manage)
    const chapters = course.chapters.map((ch) => {
      const done = canLearn && progress.completed.has(ch.id)
      const labs = course.labs.filter((lab) => lab.chapterId === ch.id)
      return {
        ...ch,
        courseId: course.id,
        content: canRead ? ch.content : '',
        videoProvider: 'None',
        isPublished: true,
        challenges: canRead
          ? labs.map((lab) => ({
              exerciseChallengeId: lab.exerciseChallengeId,
              chapterId: ch.id,
              title: lab.title,
              order: lab.order,
              category: lab.category,
              type: lab.exercise?.type ?? 'StaticAttachment',
              environment: 'None',
              isRequired: lab.isRequired,
              hasAttachment: false,
              attachmentFileName: null,
              solved: false,
            }))
          : [],
        completionPolicy: {
          requireContentRead: true,
          requireAllRequiredChallenges: true,
          requiredChallengeCount: labs.filter((lab) => lab.isRequired).length,
          theoryPassRate: 60,
        },
        progressStatus: done ? 'Completed' : canLearn && progress.opened.has(ch.id) ? 'Learning' : 'NotStarted',
        readPercent: done ? 100 : 0,
        completedAt: done ? progress.completed.get(ch.id) : null,
        theoryPaper: signedIn ? demoPaperSummary(course.id, ch.id) : null,
      }
    })
    const completedCount = chapters.filter((ch) => ch.progressStatus === 'Completed').length
    const lastStudiedAt = canLearn
      ? Math.max(0, ...course.chapters.map((ch) => progress.opened.get(ch.id) ?? 0)) || null
      : null
    return {
      id: course.id,
      title: course.title,
      slug: 'demo-notebook-' + course.id,
      coverUrl: null,
      summary: course.summary,
      tags: course.tags,
      description: course.description,
      status: 'Published',
      enrollmentPolicy: 'AutoApprove',
      enrollmentStatus: signedIn && progress.enrolled.has(course.id) ? 'Approved' : null,
      canLearn,
      canEdit: signedIn,
      canManageTeachers: signedIn,
      canManageEnrollments: signedIn,
      canDelete: false,
      chapterCount: chapters.length,
      resourceCount: course.resources.length,
      completedChapterCount: completedCount,
      totalChapterCount: chapters.length,
      progressStatus:
        completedCount === chapters.length ? 'Completed' : lastStudiedAt ? 'Learning' : 'NotStarted',
      createdAt: course.createdAt,
      updatedAt: course.createdAt + 7 * day,
      lastStudiedAt,
      teachers: [{
        teacherId: teacher.id, realName: teacher.realName, userName: teacher.userName,
        role: 'Owner', assignedAt: course.createdAt,
      }],
      chapters,
      resources: canRead ? course.resources.map(({ bytes, ...r }) => r) : [],
      challenges: chapters.flatMap((ch) => ch.challenges),
    }
  }

  function notebookViews() {
    return courses.map((course) => courseView(course, true, true))
  }

  function trainingCatalog() {
    const notebooks = notebookViews()
    const { courses: more, state } = trainingJournal(profile, notebooks)
    return { all: [...notebooks, ...more], state }
  }

  function studySummary() {
    const { all, state } = trainingCatalog()
    const joined = all.filter((course) => course.enrollmentStatus === 'Approved')
    return {
      approvedCourses: joined.length,
      learningCourses: joined.filter((course) => course.progressStatus === 'Learning').length,
      completedCourses: joined.filter((course) => course.progressStatus === 'Completed').length,
      pendingEnrollments: all.filter((course) => course.enrollmentStatus === 'Pending').length,
      submittedTheoryAssignments: Number(state.sheet.status === 'Submitted'),
    }
  }

  const exerciseInfo = (e) => ({
    id: e.id,
    title: e.title,
    difficulty: e.difficulty,
    category: e.category,
    tags: e.tags,
    credit: e.credit,
    type: e.type,
    isEnabled: true,
    acceptedCount: e.acceptedCount,
    submissionCount: e.submissionCount,
    solved: e.solved ?? false,
    userAcceptedCount: e.solved ? 1 : 0,
    userSubmissionCount: e.userSubmissionCount ?? 0,
    poolSource: 'Exercise',
  })
  const flagContext = { closeTime: null, instanceEntry: null, instanceEntryStatus: null, instanceEntryReadyAt: null, instanceEntryError: null, url: null, fileSize: null }

  const adminContext = { now, game, profile, practice: practice.map(exerciseInfo) }
  const directory = createDemoDirectory(adminContext)
  const readProfile = createDemoProfiles({ now, directory, courses: () => trainingCatalog().all })
  const theory = theoryBank(now)
  const banks = createDemoBanks({
    theory,
    practice: practice.map((e) => ({ ...exerciseInfo(e), content: e.content, attachment: e.attachment })),
  })
  const adminReaders = [
    banks, createDemoEvents({ ...adminContext, directory }), createDemoPeople(directory), createDemoResources(adminContext),
    createDemoTeaching({ now, directory, courses: notebookViews, theory, images: templates(now) }),
  ]
  function readAdmin(url) {
    if (url.pathname === '/api/teamlab/connection') return Response.json({ configured: false, projectName: '', endpoint: '' })
    if (url.pathname === '/api/teamlab/workspace') return Response.json({ available: false, error: '本地演示未接入组网底座。' })
    for (const read of adminReaders) {
      const result = read(url)
      if (result) return result
    }
    return fail(404, '本地演示没有对应的管理记录。')
  }

  async function route(req, url, signedIn) {
    const method = req.method
    const path = url.pathname.replace(/\/$/, '')
    const json = (value) => Response.json(value)

    const admin = /^\/api\/(?:admin|edit|v1|teamlab)(?:\/|$)/.test(path)
      || /^\/api\/exercise\/(?:\d+\/)?manage(?:\/|$)/.test(path)
      || /^\/api\/game\/\d+\/participations(?:\/|$)/.test(path)
      || (method !== 'GET' && /^\/api\/exercise(?:\/\d+)?$/.test(path))
    if (admin) {
      if (!signedIn) return fail(401, '请先登录。')
      // 管理端仅提供只读演示。两个搜索接口按原有契约使用 POST，查询条件在 URL 中。
      const search = method === 'POST' && /^\/api\/admin\/(?:teams|users)\/search$/.test(path)
      if (method !== 'GET' && !search) return fail(405, '本地演示中的管理数据只读，未执行此操作。')
      url.pathname = path
      return readAdmin(url)
    }

    if (path === '/api/config')
      return json({
        title: demoBrand.title,
        slogan: demoBrand.slogan,
        description: demoBrand.description,
        footerInfo: demoBrand.footerInfo,
        customTheme: demoBrand.customTheme,
        apiPublicKey: null,
        logoUrl: null,
        portMapping: 'Default',
        defaultLifetime: 120,
        extensionDuration: 120,
        renewalWindow: 10,
      })
    if (path === '/api/health') return json({ status: 'Healthy' })
    if (path === '/api/captcha') return json({ type: 'None' })
    if (path === '/api/account/capabilities')
      return json({ allowPasswordLogin: true, allowRegister: false, passwordRecoveryAvailable: false, emailConfirmationRequired: false, portalSso: { enabled: false } })
    if (path === '/api/account/login' && method === 'POST') {
      const input = await readJson(req)
      if (input?.userName !== demoAccount.userName || input?.password !== demoAccount.password)
        return fail(401, '演示账户或密码不正确。')
      const token = randomBytes(18).toString('hex')
      sessions.add(token)
      const res = json({})
      res.headers.append('set-cookie', sessionCookie + '=' + token + '; Path=/; HttpOnly; SameSite=Lax')
      return res
    }
    if (path === '/api/account/logout' && method === 'POST') {
      const res = json({})
      res.headers.append('set-cookie', sessionCookie + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
      return res
    }
    if (path === '/api/account/profile') return signedIn ? json(profile) : fail(401, '请先登录。')
    if (path === '/api/account/summary' && method === 'GET') {
      if (!signedIn) return fail(401, '请先登录。')
      const chapter = studyHistory().find((item) => item.continuable)
      return json({
        id: profile.userId,
        userName: profile.userName,
        role: profile.role,
        bio: profile.bio,
        avatar: profile.avatar,
        solved: overview.metrics.solved,
        activeDays: overview.metrics.activeDays,
        runningInstances: 0,
        continueItems: chapter
          ? [{ id: chapter.id, kind: 'training', title: chapter.summary, subtitle: chapter.title, route: chapter.route }]
          : [{ id: 'exercise', kind: 'practice', title: '自主练习', route: '/practice' }],
      })
    }
    if (path === '/api/users/me/private-overview') {
      if (!signedIn) return fail(401, '请先登录。')
      return method === 'GET' ? json(studySummary()) : fail(405, '学习摘要只读。')
    }
    if (path === '/api/tokens' || path.startsWith('/api/tokens/')) {
      if (!signedIn) return fail(401, '请先登录。')
      if (method !== 'GET') return fail(405, '本地演示不签发或撤销 Token。')
      if (path !== '/api/tokens') return fail(404, '未找到对应记录。')
      // 仅展示两条列表元数据。没有密钥、认证能力或可用的资源授权。
      return json([
        {
          id: '580aa002-f01d-42d7-b882-100000000001', name: '课程资料索引 · 演示',
          creatorId: profile.userId, scopes: ['assets:read', 'images:read'], resources: [],
          createdAt: now - 25 * day, expiresAt: now + 22 * day, lastUsedAt: now - 4 * day,
          requestsPerMinute: 60, revokedAt: null,
        },
        {
          id: '580aa002-f01d-42d7-b882-100000000002', name: '往期题单归档 · 演示',
          creatorId: profile.userId, scopes: ['exercises:read'], resources: [],
          createdAt: now - 120 * day, expiresAt: now - 30 * day, lastUsedAt: now - 36 * day,
          requestsPerMinute: 15, revokedAt: null,
        },
      ])
    }
    if (method === 'GET' && path.startsWith('/api/users/')) {
      const linked = readProfile(url)
      if (linked) return linked
    }
    const publicUser = '/api/users/' + profile.userId
    if (method === 'GET' && path === publicUser)
      return json({
        id: profile.userId,
        userName: profile.userName,
        role: profile.role,
        bio: profile.bio,
        avatar: profile.avatar,
        registeredAt: now - 395 * day,
        publicTeam: { id: game.ownTeam.id, name: game.ownTeam.name, avatar: null },
        taughtCourses: [],
      })
    if (method === 'GET' && path === publicUser + '/overview') {
      if ((url.searchParams.get('window') ?? '365d') !== '365d') return fail(400, '此演示档案仅提供年度统计。')
      // 已归档的协作赛与已开赛的公开场次。后台隐藏赛事不进入个人公开统计。
      const gameCount = 1 + Number(game.info.start <= now)
      return json({ ...overview, metrics: { ...overview.metrics, gameCount, courseCount: studySummary().approvedCourses } })
    }
    if (method === 'GET' && path === publicUser + '/activity') {
      const from = url.searchParams.get('from') ?? ''
      const to = url.searchParams.get('to') ?? '9999'
      return json(activity.filter((point) => point.date >= from && point.date <= to))
    }
    if (method === 'GET' && path === publicUser + '/history') {
      const type = url.searchParams.get('type') ?? 'all'
      const records = studyHistory().filter((item) => type === 'all' || type === item.type)
      const offset = Number(url.searchParams.get('cursor') ?? 0)
      const count = Number(url.searchParams.get('count') ?? 20)
      if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(count) || count < 1)
        return fail(400, '无效的分页参数。')
      return json({
        items: records.slice(offset, offset + count).map(({ continuable, ...item }) => item),
        nextCursor: offset + count < records.length ? String(offset + count) : null,
      })
    }
    if (path === '/api/posts' || path === '/api/posts/latest') return json([])

    // 赛事
    if (path === '/api/game') {
      const skip = Number(url.searchParams.get('skip') ?? 0),
        count = Number(url.searchParams.get('count') ?? 10)
      const rows = [game.info].slice(skip, skip + count).map(basicGame)
      return json({ data: rows, length: rows.length, total: 1 })
    }
    if (path === '/api/game/recent') return json([basicGame(game.info)])
    const gameRoute = /^\/api\/game\/(\d+)(?:\/(.+))?$/.exec(path)
    if (gameRoute && Number(gameRoute[1]) === game.info.id && method === 'GET') {
      const sub = gameRoute[2]
      const joined = signedIn && game.ownTeam
      if (!sub)
        return json({
          ...game.info,
          status: joined ? 'Accepted' : 'Unsubmitted',
          teamName: joined ? game.ownTeam.name : null,
          division: null,
        })
      if (sub === 'scoreboard') return json(game.scoreboard)
      if (sub === 'notices') return json(gameNotices(game.info, now))
      if (sub === 'details') {
        if (!joined) return fail(403, '仅参赛队员可查看。')
        return json({
          challenges: game.scoreboard.challenges,
          challengeCount: game.scoreboard.challengeCount,
          rank: game.ownTeam,
          teamToken: '',
          writeupRequired: false,
          writeupDeadline: game.info.end,
        })
      }
      const challenge = /^challenges\/(\d+)(?:\/attachments\/([^/]+))?$/.exec(sub)
      if (challenge) {
        if (!joined) return fail(403, '仅参赛队员可查看。')
        const c = game.source.challenges.find((row) => row.id === Number(challenge[1]))
        if (!c) return fail(404, '题目不存在。')
        const bytes = game.attachments.get(c.id)
        if (challenge[2]) {
          if (!bytes || challenge[2] !== c.attachment) return fail(404, '附件不存在。')
          return downloadCsv(bytes, c.attachment)
        }
        const solved = game.ownTeam.solvedChallenges.some((s) => s.id === c.id)
        return json({
          id: c.id,
          title: c.title,
          content: c.content,
          category: c.category,
          hints: c.hints ?? [],
          score: c.score,
          type: c.type,
          environment: 'None',
          context: bytes ? {
            ...flagContext,
            url: path + '/attachments/' + encodeURIComponent(c.attachment),
            fileSize: bytes.length,
          } : flagContext,
          limit: 0,
          attempts: 0,
          deadline: null,
          flags: [{ id: c.id, orderIndex: 1, description: null, customName: null, answerType: 'Text', solved }],
        })
      }
    }
    if (gameRoute && method === 'POST' && /^challenges\/\d+$/.test(gameRoute[2] ?? '')) return unjudged()

    // 练习
    if (path === '/api/exercise' && method === 'GET') return signedIn ? json(practice.map(exerciseInfo)) : fail(401, '请先登录。')
    if (path === '/api/exercise/page' && method === 'GET') {
      if (!signedIn) return fail(401, '请先登录。')
      const q = (name) => url.searchParams.get(name) ?? url.searchParams.get(name.toLowerCase())
      const page = Math.max(1, Number(q('Page') ?? 1)),
        pageSize = Math.max(1, Number(q('PageSize') ?? 20))
      // 前端发送复数参数（Categories / Difficulties，可重复）与 Solved。
      const all = (plural, singular) => [...url.searchParams.getAll(plural), ...url.searchParams.getAll(singular)]
      const categories = all('Categories', 'Category'),
        difficulties = all('Difficulties', 'Difficulty'),
        search = q('Search')?.trim(),
        solved = q('Solved')
      const rows = practice.filter(
        (e) =>
          (!categories.length || categories.includes(e.category)) &&
          (!difficulties.length || difficulties.includes(e.difficulty)) &&
          (solved !== 'true' || e.solved) &&
          (solved !== 'false' || !e.solved) &&
          (!search || e.title.includes(search) || e.tags.some((t) => t.includes(search)))
      )
      return json({
        items: rows.slice((page - 1) * pageSize, page * pageSize).map(exerciseInfo),
        total: rows.length,
        page,
        pageSize,
        enabledCount: practice.length,
        containerCount: 0,
        tags: [...new Set(practice.flatMap((e) => e.tags))],
      })
    }
    const exercise = /^\/api\/exercise\/(\d+)(?:\/(.+))?$/.exec(path)
    if (exercise) {
      if (!signedIn) return fail(401, '请先登录。')
      const e = practice.find((row) => row.id === Number(exercise[1]))
      if (!e) return fail(404, '练习不存在。')
      const attachmentPath = e.attachment ? 'attachments/' + encodeURIComponent(e.attachment) : null
      if (method === 'GET' && exercise[2]?.startsWith('attachments/'))
        return exercise[2] === attachmentPath ? downloadCsv(e.attachmentBytes, e.attachment) : fail(404, '附件不存在。')
      if (!exercise[2] && method === 'GET')
        return json({
          ...exerciseInfo(e),
          content: e.content,
          hints: [],
          flags: [{ id: e.id, orderIndex: 1, description: null, customName: null, answerType: 'Text', attachmentUrl: null, attachmentFileSize: null }],
          solvedFlagIds: e.solved ? [e.id] : [],
          attempts: e.userSubmissionCount ?? 0,
          limit: null,
          queue: null,
          context: attachmentPath
            ? { ...flagContext, url: path + '/' + attachmentPath, fileSize: e.attachmentBytes.length }
            : flagContext,
        })
      if (exercise[2] === 'flag' && method === 'POST') return unjudged()
      return fail(405, '静态练习不提供此操作。')
    }

    // 培训
    const base = '/api/training/courses'
    if (path === base && method === 'GET') {
      if (!signedIn) return fail(401, '请先登录。')
      return json(courses.map((c) => {
        const { chapters, resources, challenges, ...summary } = courseView(c, true)
        return summary
      }))
    }
    if (path === base + '/overview') {
      if (!signedIn) return fail(401, '请先登录。')
      const checkIns = trainingActivity.filter((point) => point.checkedIn).map(({ date }) => ({
        date,
        checkedAt: Date.parse(date + 'T00:00:00+08:00'),
        isToday: date === today,
      }))
      return json({ activity: trainingActivity, checkIns, checkInDays: checkIns.length })
    }
    const training = /^\/api\/training\/courses\/(\d+)(?:\/(.+))?$/.exec(path)
    if (training) {
      const course = courses.find((c) => c.id === Number(training[1]))
      if (!course) return fail(404, '课程不存在。')
      const sub = training[2]
      if (!sub && method === 'GET') return json(courseView(course, signedIn))
      if (!signedIn) return fail(401, '请先登录参加课程。')
      if (sub === 'enroll' && (method === 'POST' || method === 'DELETE')) {
        progress.enrolled[method === 'POST' ? 'add' : 'delete'](course.id)
        return json({})
      }
      if (!progress.enrolled.has(course.id)) return fail(403, '请先报名参加课程。')
      const resource = /^resources\/(\d+)\/download$/.exec(sub ?? '')
      if (resource && method === 'GET') {
        const r = course.resources.find((row) => row.id === Number(resource[1]))
        if (!r) return fail(404, '资源不存在。')
        return new Response(r.bytes, {
          headers: {
            'content-type': 'text/csv; charset=utf-8',
            'content-disposition': 'attachment; filename="' + r.fileName + '"',
          },
        })
      }
      const chapter = /^chapters\/(\d+)(?:\/(.+))?$/.exec(sub ?? '')
      if (chapter) {
        const view = courseView(course, true)
        const ch = view.chapters.find((row) => row.id === Number(chapter[1]))
        if (!ch) return fail(404, '章节不存在。')
        if (!chapter[2] && method === 'GET') {
          progress.opened.set(ch.id, Date.now())
          return json({ ...ch, progressStatus: progress.completed.has(ch.id) ? 'Completed' : 'Learning' })
        }
        if (chapter[2] === 'complete' && method === 'POST') {
          if (ch.challenges.some((item) => item.isRequired && !item.solved)) return fail(400, '请先完成本章实操。')
          if (!progress.completed.has(ch.id)) progress.completed.set(ch.id, Date.now())
          return json({ ...ch, progressStatus: 'Completed', readPercent: 100, completedAt: progress.completed.get(ch.id) })
        }
        return fail(404, '此章节没有这项活动。')
      }
      const lab = /^challenges\/(\d+)(?:\/(submit))?$/.exec(sub ?? '')
      if (lab) {
        const found = course.labs.find((row) => row.exerciseChallengeId === Number(lab[1]))
        if (!found) return fail(404, '此课程没有这项实操。')
        if (lab[2] === 'submit' && method === 'POST') return unjudged()
        if (!lab[2] && method === 'GET')
          return json({
            exerciseChallengeId: found.exerciseChallengeId,
            id: found.exerciseChallengeId,
            courseId: course.id,
            chapterId: found.chapterId,
            title: found.title,
            category: found.category,
            type: found.exercise?.type ?? 'StaticAttachment',
            environment: 'None',
            isRequired: found.isRequired,
            content: found.exercise?.content ?? '',
            attempts: 0,
            limit: 0,
            solved: false,
            context: flagContext,
          })
      }
      return fail(404, '演示课程没有此资源。')
    }

    if (path === '/api/team' && method === 'GET') return signedIn ? json([]) : fail(401, '请先登录。')
    return null
  }

  return function handler(req, res) {
    const url = new URL(req.url, 'http://localhost')
    const token = /(?:^|;\s*)yinyu_demo_session=([0-9a-f]+)/.exec(req.headers.cookie || '')?.[1]
    const signedIn = !!token && sessions.has(token)
    if (url.pathname === '/api/account/logout' && token) sessions.delete(token)
    route(req, url, signedIn)
      .then((result) => send(res, result ?? fail(404, '本地演示未提供此接口。')))
      .catch((error) => send(res, fail(error.status || 500, error.status ? error.message : '演示 API 内部错误。')))
  }
}

const basicGame = ({ id, title, summary, poster, limit, start, end }) => ({ id, title, summary, poster, limit, start, end })

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 64 * 1024) throw Object.assign(new Error('请求数据过大。'), { status: 413 })
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString() || '{}')
  } catch {
    throw Object.assign(new Error('无效的 JSON。'), { status: 400 })
  }
}

async function send(res, response) {
  res.statusCode = response.status
  for (const [key, value] of response.headers) if (key !== 'set-cookie') res.setHeader(key, value)
  const cookies = response.headers.getSetCookie()
  if (cookies.length) res.setHeader('set-cookie', cookies)
  res.end(Buffer.from(await response.arrayBuffer()))
}
