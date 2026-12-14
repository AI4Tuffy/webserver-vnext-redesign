// 本地内存演示 API。数据来自 scripts/demo-data，只供本机预览，不写盘，进程退出即丢弃。
// 内置演示账户支持 demo / demo 简写。判题未配置：答案提交如实返回 503。
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { studyDaySample } from './demo-seed-content.mjs'
import { memberOverview } from './demo-seed-dossier.mjs'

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
  // 演示账户归属排名表中的「墨线工作台」（编号 1）。
  const ownTeam = items.find((team) => team.id === 1) ?? null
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
    // 在「用校验位复核抄录」中复用题库的两项选做实验，供本地切换实验单。
    const extra = course.id === 1
      ? exercises.filter((e) => [6, 8].includes(e.id)).map((e, i) => ({
          exerciseChallengeId: e.id,
          title: e.title,
          category: e.category,
          order: course.challenges.length + i + 1,
          isRequired: false,
        }))
      : []
    const labs = [...course.challenges, ...extra].map((lab) => {
      const exercise =
        exercises.find((e) => e.id === lab.exerciseChallengeId) ?? exercises.find((e) => e.title === lab.title)
      return { ...lab, exercise, chapterId: course.chapters.at(-1).id }
    })
    return { ...course, createdAt, resources, labs }
  })
}

// 题面长度、资源组合和本地只读观测页均只用于 dev:demo。
const clockId = 14
const extraPractice = [
  {
    id: clockId,
    title: '时钟校对',
    category: 'Misc',
    difficulty: 'Normal',
    tags: ['时间序列', '时钟偏差'],
    type: 'DynamicContainer',
    attachment: 'clock.csv',
    attachmentBytes: Buffer.from('pulse,a_ms,b_ms\n01,1000,1012\n02,2000,2012\n03,3000,3019\n04,4000,4012\n05,5000,5012\n'),
    content: `两座观测站同时记录了五次闪光。下载原始读数，再开启练习靶机查看值班记录。请找出 B 站时钟相对 A 站的固定偏差。

## 两本观测手记

山顶的 A 站每天用标准时钟校时。山脚的 B 站昨天更换了电池，重启后直接沿用了旧的时间设置。两站的时钟走得一样快，起点却可能不同。

当晚，工作人员从山腰发出五次闪光。每次闪光都会让两台记录仪各记下一行。值班员按闪光编号把两份记录合并，保留了未经修正的原始读数。

## 读懂附件

文件第一行给出字段名，每一行对应同一次闪光。编号有前导零，时间单位均为毫秒。

| 字段 | 含义 |
| --- | --- |
| pulse | 闪光编号 |
| a_ms | A 站记录时刻 |
| b_ms | B 站记录时刻 |

可以先在纸上作一列差值。用每行的 B 站读数减去 A 站读数，保留正负号。若结果为正，表示在同一时刻 B 站显示的数值更大。

## 一次延迟

B 站在观测期间遇到过一次写入延迟。设备把写入完成的时刻记成了闪光到达的时刻。值班员单独记下了对应的编号和延迟量。

开启上方靶机后，打开实例入口核对这条记录。本地演示提供只读观测页，无需安装工具。只修正受影响的那次读数，其他四次保持原样。

## 复核结果

逐行比较修正后的差值。若五行仍有不同，检查是否把写入延迟加到了时钟读数上，或者将闪光编号当成了时间。

最后用求得的偏差把 B 站的五次记录换算回 A 站的时间。首尾两次闪光的间隔应与原表中的 A 站记录一致。

## 提交格式

将偏差写成十进制整数，正号省略，不带单位。若 B 站慢了 5 毫秒，应填写 \`yinyu{-5}\`。`,
  },
  {
    id: 15,
    title: '展册的页内书签',
    category: 'Web',
    difficulty: 'Baby',
    tags: ['网址解析', '片段标识'],
    content: '一张书签指向 `https://example.invalid/album?year=2026#plate-07`。取出定位页内位置的片段，去掉开头的井号，按 `yinyu{片段}` 提交。',
  },
  {
    id: 16,
    title: '暗房里的第六张底片',
    category: 'Forensics',
    difficulty: 'Easy',
    tags: ['文件元数据', '时间排序'],
    attachment: 'film.csv',
    attachmentBytes: Buffer.from('id,exposed_at,scanned_at\nF,18:22,19:22\nB,18:35,19:15\nA,18:10,19:10\nD,18:27,19:18\nC,18:31,19:25\nE,18:38,19:12\n'),
    content: `六张底片冲洗完毕后，扫描员按晾干顺序给它们编了号。请把它们还原为拍摄顺序。

## 工作台上的两只钟

相机记录每张底片的曝光时刻，扫描仪则在生成电子副本时写入另一个时刻。两只钟已经校准，记录都来自同一天。

附件中的每一行对应一张底片。第一列是底片代号，第二列 \`exposed_at\` 是曝光时刻，最后一列 \`scanned_at\` 是扫描时刻。

## 复原展览顺序

按拍摄时刻从早到晚拼接六个大写字母。保留每张底片原有的代号，不要添加空格或逗号。

例如，若只有三张底片，拍摄顺序依次是 B、A、C，则提交 \`yinyu{BAC}\`。`,
  },
  {
    id: 17,
    title: '最后一班摆渡船',
    category: 'PPC',
    difficulty: 'Medium',
    tags: ['路径规划', '时间约束'],
    content: `你在 16:00 抵达北岸码头，要把一箱印样送到南岸。途中可以换船，求最早到达的时间。

## 今日船期

| 出发地 | 目的地 | 开船 | 靠岸 |
| --- | --- | --- | --- |
| 北岸 | 南岸 | 16:05 | 16:52 |
| 北岸 | 灯塔 | 16:08 | 16:21 |
| 灯塔 | 南岸 | 16:22 | 16:35 |
| 灯塔 | 南岸 | 16:27 | 16:48 |
| 北岸 | 书岛 | 16:12 | 16:24 |
| 书岛 | 南岸 | 16:27 | 16:44 |

## 换船规则

搬运印样需要整整三分钟。若在 16:20 靠岸，最早能搭乘 16:23 开出的船。首程不需要预留搬运时间。所有船均按表运行，每条航线只发一班。

## 提交格式

按 24 小时制拼接小时和分钟，省略冒号。例如 17:03 写作 \`yinyu{1703}\`。`,
  },
].map((row) => ({ type: 'StaticAttachment', credit: false, acceptedCount: 0, submissionCount: 0, ...row }))

// 每次登录独立持有一份限时观测记录。按读取时刻计算阶段，不启动容器或后台定时器。
function clockPreview(session, method, action, host, now) {
  if (session.clock?.closeTime <= now) delete session.clock
  if (action === 'container' && method === 'POST') {
    session.clock ??= { readyAt: now + 5000, closeTime: now + 30 * 60000 }
    return new Response(null, { status: 202 })
  }
  if (action === 'container' && method === 'DELETE') {
    delete session.clock
    return new Response(null, { status: 204 })
  }
  const clock = session.clock
  if (!clock) return action ? fail(404, '请先开启观测页。') : {}
  const wait = clock.readyAt - now
  if (action && wait > 0) return fail(409, '观测记录准备中。')
  if (action === 'container/extend' && method === 'POST') {
    clock.closeTime += 15 * 60000
    return new Response(null, { status: 204 })
  }
  if (action === 'journal' && method === 'GET')
    return new Response('时钟校对 · B 站值班记录（本地演示）\n\n闪光编号 03\n写入延迟 7 毫秒\n其余四次记录正常。', {
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'private, no-store' },
    })
  if (action) return fail(405, '观测页不提供此操作。')
  if (wait > 2500)
    return { queue: { operation: 'Create', status: 'Pending', queuePosition: 2, peopleAhead: 1, stageMessage: '演示环境排队中' } }
  if (wait > 0) return { context: { instanceEntryStatus: 'Pending' } }
  if (!/^(?:127\.0\.0\.1|localhost):\d+$/.test(host)) return fail(400, '请使用本地预览地址。')
  return { context: { closeTime: clock.closeTime, instanceEntryStatus: 'Ready', instanceEntry: 'http://' + host + '/api/exercise/' + clockId + '/journal' } }
}

export function createDemoApi() {
  const practice = load('practice.json').map((row) => ({
    ...row,
    attachmentBytes: row.attachment ? readFileSync(join(dataDir, row.attachment)) : null,
  }))
  practice.push(...extraPractice)
  const game = gameFixture(load('solve-journal-game.json'))
  const courses = courseFixtures(load('course-notebooks.json'), practice)
  const sessions = new Map()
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

  function courseView(course, signedIn) {
    const canLearn = signedIn && progress.enrolled.has(course.id)
    const chapters = course.chapters.map((ch) => {
      const done = canLearn && progress.completed.has(ch.id)
      const labs = course.labs.filter((lab) => lab.chapterId === ch.id)
      return {
        ...ch,
        courseId: course.id,
        content: canLearn ? ch.content : '',
        videoProvider: 'None',
        isPublished: true,
        challenges: canLearn
          ? labs.map((lab) => ({
              exerciseChallengeId: lab.exerciseChallengeId,
              chapterId: ch.id,
              title: lab.title,
              order: lab.order,
              category: lab.category,
              type: lab.exercise?.type ?? 'StaticAttachment',
              environment: 'None',
              isRequired: lab.isRequired,
              hasAttachment: Boolean(lab.exercise?.attachment),
              attachmentFileName: lab.exercise?.attachment ?? null,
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
        theoryPaper: null,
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
      canEdit: false,
      canManageTeachers: false,
      canManageEnrollments: false,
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
      teachers: [{ realName: '研习编辑部', userName: '研习编辑部', role: 'Owner' }],
      chapters,
      resources: canLearn ? course.resources.map(({ bytes, ...r }) => r) : [],
      challenges: chapters.flatMap((ch) => ch.challenges),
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

  async function route(req, url, session) {
    const signedIn = Boolean(session)
    const method = req.method
    const path = url.pathname.replace(/\/$/, '')
    const json = (value) => Response.json(value)

    if (path === '/api/config')
      return json({
        title: 'YINYU 本地演示',
        slogan: '本地演示数据',
        description: null,
        footerInfo: null,
        customTheme: null,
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
      const shortcut = input?.userName === 'demo' && input?.password === 'demo'
      const original = input?.userName === demoAccount.userName && input?.password === demoAccount.password
      if (!shortcut && !original) return fail(401, '演示账户或密码不正确。')
      const token = randomBytes(18).toString('hex')
      sessions.set(token, {})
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
    const publicUser = '/api/users/' + profile.userId
    if (method === 'GET' && path === publicUser)
      return json({
        id: profile.userId,
        userName: profile.userName,
        role: profile.role,
        bio: profile.bio,
        avatar: profile.avatar,
        registeredAt: now - 395 * day,
        publicTeam: null,
        taughtCourses: [],
      })
    if (method === 'GET' && path === publicUser + '/overview') {
      if ((url.searchParams.get('window') ?? '365d') !== '365d') return fail(400, '此演示档案仅提供年度统计。')
      return json({ ...overview, metrics: { ...overview.metrics, courseCount: progress.enrolled.size } })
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
      if (sub === 'notices') return json([])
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
        tags = all('Tags', 'Tag'),
        sources = all('Sources', 'Source'),
        search = q('Search')?.trim(),
        solved = q('Solved')
      const rows = practice.filter(
        (e) =>
          (!categories.length || categories.includes(e.category)) &&
          (!difficulties.length || difficulties.includes(e.difficulty)) &&
          (!tags.length || tags.some((tag) => e.tags.includes(tag))) &&
          (!sources.length || sources.includes('Exercise')) &&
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
        containerCount: practice.filter((e) => e.type.endsWith('Container')).length,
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
      if (exercise[2] === 'flag' && method === 'POST') return unjudged()
      const preview = e.id === clockId ? clockPreview(session, method, exercise[2], req.headers.host, Date.now()) : {}
      if (preview instanceof Response) return preview
      if (!exercise[2] && method === 'GET')
        return json({
          ...exerciseInfo(e),
          content: e.content,
          hints: [],
          flags: [{ id: e.id, orderIndex: 1, description: null, customName: null, answerType: 'Text', attachmentUrl: null, attachmentFileSize: null }],
          solvedFlagIds: e.solved ? [e.id] : [],
          attempts: e.userSubmissionCount ?? 0,
          limit: null,
          queue: preview.queue ?? null,
          context: {
            ...flagContext,
            ...preview.context,
            ...(attachmentPath && { url: path + '/' + attachmentPath, fileSize: e.attachmentBytes.length }),
          },
        })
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
            context: found.exercise?.attachment
              ? {
                  ...flagContext,
                  url: '/api/exercise/' + found.exercise.id + '/attachments/' + encodeURIComponent(found.exercise.attachment),
                  fileSize: found.exercise.attachmentBytes.length,
                }
              : flagContext,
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
    const session = sessions.get(token)
    if (url.pathname === '/api/account/logout' && token) sessions.delete(token)
    route(req, url, session)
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
