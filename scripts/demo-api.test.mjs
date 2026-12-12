import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createDemoApi, demoAccount } from './demo-api.mjs'
import { createSeedGateway } from './demo-seed.mjs'
import { createTrainingJournal } from './demo-seed-training.mjs'

async function serve(t, handler) {
  const server = createServer(handler).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => {
    server.close(resolve)
    server.closeAllConnections()
  }))
  return 'http://127.0.0.1:' + server.address().port
}

async function preview(t) {
  const trainingJournal = createTrainingJournal()
  const target = await serve(t, createDemoApi({ trainingJournal }))
  const origin = await serve(t, createSeedGateway(target, { trainingJournal }).request)
  const guest = (path) => fetch(origin + path)
  const login = await fetch(origin + '/api/account/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(demoAccount),
  })
  assert.equal(login.status, 200)
  const cookie = login.headers.getSetCookie()[0].split(';')[0]
  const member = (path, method = 'GET') => fetch(origin + path, { method, headers: { cookie } })
  const get = async (path) => {
    const response = await member(path)
    assert.equal(response.status, 200, path)
    return response.json()
  }
  return { get, guest, member }
}

test('赛题卷宗的明信片目录可由参赛队员下载，题目字节数与真实文件一致', async (t) => {
  const { get, guest, member } = await preview(t)
  const route = '/api/game/1/challenges/3'
  const { context, hints } = await get(route)
  assert.equal(hints.length, 1)
  assert.match(hints[0], /查询串/)
  assert.equal((await guest(context.url)).status, 403)
  assert.equal((await member(route + '/attachments/unrelated.csv')).status, 404)
  assert.equal((await member(context.url.replace('/challenges/3/', '/challenges/4/'))).status, 404)
  const download = await member(context.url)
  assert.equal(download.status, 200)
  assert.match(download.headers.get('content-type'), /^text\/csv/)
  assert.equal(download.headers.get('content-disposition'), 'attachment; filename="route-postcards.csv"')
  const expected = await readFile(new URL('./demo-data/route-postcards.csv', import.meta.url))
  assert.equal(context.fileSize, expected.length)
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), expected)
  assert.match(expected.toString(), /^03,https:\/\/example\.invalid\/notebook\?/m)
})

test('登录后可从纸带练习详情下载与题目绑定的采样原表', async (t) => {
  const { get, guest, member } = await preview(t)
  const route = '/api/exercise/10'
  const { context } = await get(route)
  assert.equal(context.url, route + '/attachments/sample-trace-4ms.csv')
  assert.equal((await guest(context.url)).status, 401)
  assert.equal((await member(route + '/attachments/route-postcards.csv')).status, 404)
  assert.equal((await member(context.url.replace('/10/', '/11/'))).status, 404)
  assert.equal((await get('/api/exercise/11')).context.url, null)
  const download = await member(context.url)
  assert.equal(download.status, 200)
  assert.match(download.headers.get('content-type'), /^text\/csv/)
  assert.equal(download.headers.get('content-disposition'), 'attachment; filename="sample-trace-4ms.csv"')
  const expected = await readFile(new URL('./demo-data/sample-trace-4ms.csv', import.meta.url))
  assert.equal(context.fileSize, expected.length)
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), expected)
})

test('练习按真实分类与多值难度参数筛选，分页只统计筛后题目', async (t) => {
  const { get, guest } = await preview(t)
  const path = '/api/exercise/page'
  assert.equal((await guest(path)).status, 401)
  const all = (await get(path)).items
  for (const category of ['Crypto', 'Web']) {
    const expected = all.filter((row) => row.category === category)
    assert(expected.length > 0 && expected.length < all.length)
    const page = await get(path + '?Categories=' + category)
    assert.deepEqual(page.items, expected)
    assert.equal(page.total, expected.length)
  }
  const subset = await get(path + '?Categories=Crypto&Difficulties=Easy&Difficulties=Normal')
  assert.deepEqual(subset.items.map((row) => row.difficulty), ['Easy'])
  const last = await get(path + '?Categories=Crypto&PageSize=1&Page=2')
  assert.equal(last.total, 2)
  assert.equal(last.items.length, 1)
  assert.equal(last.items[0].category, 'Crypto')
  assert.equal((await get(path + '?Categories=Web&Difficulties=Insane')).total, 0)
})

test('题库目录、个人统计与详情使用一致的练习种子', async (t) => {
  const { get } = await preview(t)
  const page = await get('/api/exercise/page')
  assert.equal(page.enabledCount, 12)
  assert.equal(new Set(page.items.map((row) => row.id)).size, 12)
  assert.deepEqual(page.items, await get('/api/exercise'))
  const completed = await get('/api/exercise/page?Solved=true')
  assert.equal(completed.total, 2)
  assert.deepEqual(completed.items, page.items.filter((row) => row.solved))
  const remaining = await get('/api/exercise/page?Solved=false')
  assert.deepEqual(remaining.items, page.items.filter((row) => !row.solved))
  assert.equal(page.items.filter((row) => row.submissionCount === 0).length, 1)
  assert(page.items.some((row) => row.difficulty === 'Baby' && row.acceptedCount / row.submissionCount > 0.8))
  assert(page.items.some((row) => row.difficulty === 'Insane' && row.acceptedCount / row.submissionCount < 0.2))
  for (const row of page.items) {
    const tags = row.tags.filter((tag) => !tag.startsWith('training:'))
    assert(tags.length >= 1 && tags.length <= 2 && tags.every((tag) => /\p{Script=Han}/u.test(tag)))
    assert(row.acceptedCount >= row.userAcceptedCount && row.acceptedCount <= row.submissionCount)
    assert(row.userSubmissionCount >= row.userAcceptedCount && row.userSubmissionCount <= row.submissionCount)
    const detail = await get('/api/exercise/' + row.id)
    assert.equal(detail.attempts, row.userSubmissionCount)
    assert.equal(detail.solved, row.solved)
    assert.deepEqual(detail.solvedFlagIds, row.solved ? detail.flags.map((flag) => flag.id) : [])
  }
})

test('演示管理员的首页、继续入口与四人战队档案可通过同源网关读取', async (t) => {
  const { get, guest } = await preview(t)
  assert.equal((await guest('/api/account/summary')).status, 401)
  const profile = await get('/api/account/profile')
  const summary = await get('/api/account/summary')
  assert.equal(summary.id, profile.userId)
  const resume = summary.continueItems[0]
  assert.match(resume.route, /^\/training\/courses\/\d+\/chapters\/\d+$/)
  assert.equal((await get('/api' + resume.route)).title, resume.subtitle)

  const teams = await get('/api/team')
  const clockwork = teams.find((team) => team.name === '钟摆实验室')
  const captain = clockwork.members.find((member) => member.captain)
  const captainPath = '/api/users/' + captain.id
  assert.equal((await get(captainPath)).publicTeam.id, clockwork.id)
  assert.equal((await get(captainPath + '/overview?window=365d')).dimensions.length, 8)
  const members = teams.find((team) => team.name === '墨线工作台').members
  assert.equal(members.length, 4)
  assert(members.some((member) => member.id === profile.userId))
  for (const member of members) {
    const stats = await get('/api/users/' + member.id + '/overview?window=365d')
    assert.equal(stats.dimensions.length, 8)
    assert.equal(stats.trend.at(-1).cumulativeSolved, stats.metrics.solved)
  }
  const base = '/api/users/' + profile.userId
  const activity = await get(base + '/activity')
  assert.equal(activity.length, 365)
  const levels = activity.map(({ total }) => [1, 2, 3, 5].filter((threshold) => total >= threshold).length)
  assert.equal(new Set(levels).size, 5)
  assert.equal(activity.filter((point) => point.total).length, summary.activeDays)
  const slice = activity.slice(170, 177)
  assert.deepEqual(await get(base + '/activity?from=' + slice[0].date + '&to=' + slice.at(-1).date), slice)
  assert.equal((await get(base + '/history?type=training')).items[0].route, resume.route)
  assert.deepEqual((await get(base + '/history?type=teaching')).items, [])
})

test('本地管理题库只读，公开题面不展示草稿，分类与标签搜索同步更新统计', async (t) => {
  const { get, guest, member } = await preview(t)
  const path = '/api/exercise/manage/page'
  const questionPath = '/api/admin/theory/questions'
  for (const url of [path, questionPath, '/api/exercise/1/manage', '/api/teamlab/connection']) {
    assert.equal((await guest(url)).status, 401)
  }
  const catalog = await get(path)
  const published = await get('/api/exercise')
  assert.deepEqual(catalog.items.filter((item) => item.isEnabled), published)
  assert.equal(catalog.enabledCount, published.length)
  assert(catalog.total > published.length)
  assert(catalog.containerCount > 0)
  const byId = await get(path + '?Search=%23102')
  assert.deepEqual([byId.total, byId.enabledCount, byId.containerCount], [1, 0, 1])
  assert.equal((await get(path + '?Search=点阵')).items[0].id, 103)
  assert.equal((await get(path + '?Page=99&PageSize=4')).page, Math.ceil(catalog.total / 4))
  const exercise = await get('/api/exercise/102/manage')
  assert.equal(exercise.isEnabled, false)
  assert.equal(exercise.environment, 'Docker')
  assert.deepEqual(exercise.flags, [])
  assert.equal((await member('/api/exercise/102')).status, 404)
  assert.equal((await member('/api/exercise/102', 'DELETE')).status, 405)
  assert.equal((await get(path)).total, catalog.total)
  const questions = await get(questionPath)
  assert(new Set(questions.map((item) => item.bankName)).size >= 3)
  assert(questions.every((item) => item.answerIndexes.every((i) => i >= 0 && i < item.options.length)))
  assert.equal((await get(questionPath + '?keyword=会话&skip=2&count=1'))[0].id, 3)
  assert.equal((await member(questionPath, 'POST')).status, 405)
  assert.equal((await get('/api/teamlab/connection')).configured, false)
  assert.equal((await get('/api/teamlab/workspace')).available, false)
})

test('管理数据经过同源登录校验，只读搜索之外的管理写请求不会改动数据', async (t) => {
  const { get, guest, member } = await preview(t)
  for (const path of [
    '/api/edit/games', '/api/v1/nodes', '/api/v1/nodes/metrics/history', '/api/v1/deployment-targets',
    '/api/admin/users', '/api/admin/teams', '/api/admin/student-groups', '/api/admin/config',
    '/api/admin/logs', '/api/v1/image-templates', '/api/game/1/participations', '/api/v1/phases/1',
  ]) {
    assert.equal((await guest(path)).status, 401, path)
    assert.equal((await member(path)).status, 200, path)
  }

  for (const collection of ['users', 'teams']) {
    const root = '/api/admin/' + collection
    const search = await member(root + '/search?hint=' + (collection === 'users' ? 'demo-admin' : '墨线'), 'POST')
    assert.equal(search.status, 200)
    assert.equal((await search.json()).data.length, 1)
    assert.equal((await member(root + '/search', 'DELETE')).status, 405)
    assert.equal((await member(root, 'POST')).status, 405)
  }
  const game = await get('/api/game/1')
  assert.equal((await get('/api/edit/games/1')).title, game.title)
  assert.equal((await member('/api/edit/games/1', 'PUT')).status, 405)
  assert.equal((await get('/api/edit/games/1')).title, game.title)
  assert.equal((await member('/api/v1/nodes/1', 'DELETE')).status, 405)
  assert.equal((await member('/api/admin/unknown')).status, 404)
})

test('前台、后台、报名名单与积分榜使用同一支队伍及成员编号', async (t) => {
  const { get } = await preview(t)
  const directory = new Map((await get('/api/admin/teams?count=100')).data.map((team) => [team.id, team]))
  const memberIds = (team) => team.members.map((member) => member.id)
  const teams = await get('/api/team')
  for (const team of teams) {
    assert.equal(directory.get(team.id).name, team.name)
    assert.deepEqual(memberIds(directory.get(team.id)), memberIds(team))
  }
  const home = teams.find((team) => team.name === '墨线工作台')
  for (const game of (await get('/api/edit/games')).data) {
    for (const { team, registeredMembers } of await get('/api/game/' + game.id + '/participations')) {
      const listed = directory.get(team.id)
      assert.equal(listed.name, team.name)
      assert.deepEqual(memberIds(listed), registeredMembers)
      assert.equal(listed.members.find((user) => user.captain).id, team.captainId)
    }
    if (game.hidden) continue
    const board = await get('/api/game/' + game.id + '/scoreboard')
    assert.ok(board.items.some((team) => team.id === home.id))
    for (const team of board.items) assert.equal(directory.get(team.id).name, team.name)
    assert.deepEqual(await get('/api/game/' + game.id + '/notices'), await get('/api/edit/games/' + game.id + '/notices'))
  }
})

test('个人摘要只对登录者开放，课程及完课数与补充目录动态同步', async (t) => {
  const { get, guest, member } = await preview(t)
  const own = '/api/users/me/private-overview'
  const courses = '/api/training/courses'
  const profile = await get('/api/account/profile')
  const user = '/api/users/' + profile.userId
  assert.equal((await guest(own)).status, 401)
  assert.equal((await member(own, 'POST')).status, 405)
  const check = async () => {
    const catalog = await get(courses)
    const detail = await get(own)
    const publicSummary = await get(user + '/overview')
    const enrolled = catalog.filter((course) => course.canLearn)
    assert.equal(detail.approvedCourses, enrolled.length)
    assert.equal(publicSummary.metrics.courseCount, enrolled.length)
    assert.equal(detail.learningCourses, enrolled.filter((course) => course.progressStatus === 'Learning').length)
    assert.equal(detail.completedCourses, enrolled.filter((course) => course.progressStatus === 'Completed').length)
    assert.equal((await get(courses + '/overview')).joinedCourseCount, enrolled.length)
    return detail.approvedCourses
  }
  const total = await check()
  assert.equal(total, 5)
  assert.equal((await member(courses + '/881004/enroll', 'POST')).status, 200)
  assert.equal(await check(), total + 1)
  assert.equal((await member(courses + '/881004/enroll', 'DELETE')).status, 200)
  assert.equal(await check(), total)
  assert.equal((await get(user)).publicTeam.id, (await get('/api/game/1/details')).rank.id)
})

test('演示 Token 只有列表展示信息，禁止访客读取、签发及撤销', async (t) => {
  const { get, guest, member } = await preview(t)
  const path = '/api/tokens'
  assert.equal((await guest(path)).status, 401)
  const rows = await get(path)
  assert.ok(rows.some((record) => record.expiresAt > Date.now()))
  assert.ok(rows.some((record) => record.expiresAt < Date.now()))
  for (const row of rows) {
    assert.deepEqual(row.resources, [])
    assert.deepEqual(Object.keys(row).sort(), [
      'createdAt', 'creatorId', 'expiresAt', 'id', 'lastUsedAt', 'name',
      'requestsPerMinute', 'resources', 'revokedAt', 'scopes',
    ])
    assert.equal((await member(path + '/' + row.id, 'DELETE')).status, 405)
  }
  assert.equal((await member(path, 'POST')).status, 405)
  assert.deepEqual(await get(path), rows)
})

test('内建授课名册和教师档案与课程一致，组卷草稿和教材有各自的访问边界', async (t) => {
  const { get, guest, member } = await preview(t)
  const admin = '/api/admin/training/courses'
  assert.equal((await guest(admin)).status, 401)
  const catalog = await get(admin)
  assert.deepEqual(catalog.map((course) => course.id).sort(), [1, 2])
  const available = await get('/api/training/courses')
  for (const { id, title, teachers } of catalog) {
    const root = admin + '/' + id
    const course = '/api/training/courses/' + id
    const learning = await get(course)
    const editing = await get(root)
    const preview = await (await guest(course)).json()
    assert.equal(preview.canEdit, false)
    assert.ok(preview.chapters.every((ch) => !ch.content && !ch.theoryPaper))
    assert.deepEqual(preview.resources, [])
    assert.ok(learning.canEdit && learning.canManageEnrollments && learning.canManageTeachers && !learning.canDelete)
    assert.equal(learning.title, title)
    assert.deepEqual(learning.teachers, teachers)
    assert.ok(teachers[0].assignedAt > 0)
    assert.ok(editing.chapters.every((ch) => ch.content && ch.theoryPaper.isPublished === false))
    assert.equal((await get(root + '/enrollments')).length, id === 1 ? 14 : 13)
    assert.equal((await get(root + '/theory-questions')).length, id === 1 ? 7 : 4)
    assert.deepEqual((await get(root + '/image-templates')).map((item) => item.id), [1, 2, 4])
    assert.equal((await guest(root + '/enrollments')).status, 401)
    for (const method of ['PUT', 'DELETE', 'POST']) assert.equal((await member(root, method)).status, 405)

    const { teacherId, userName } = teachers[0]
    const path = '/api/users/' + teacherId
    const teacher = await (await guest(path)).json()
    assert.equal(teacher.id, teacherId)
    assert.equal(teacher.userName, userName)
    assert.equal(teacher.role, 'Teacher')
    assert.equal(teacher.taughtCourses.length, 2)
    assert.ok(teacher.taughtCourses.some((item) => item.id === id))
    assert.ok(teacher.taughtCourses.every((taught) => available.some((item) => item.id === taught.id && item.title === taught.title)))
    assert.equal((await get(path + '/history?type=teaching')).items.length, 2)
    assert.ok(!('email' in teacher) && !('stdNumber' in teacher) && !('ip' in teacher))

    assert.equal((await member(course + '/enroll', 'DELETE')).status, 200)
    assert.equal((await get(course)).canLearn, false)
    assert.equal((await member(course + '/chapters/' + editing.chapters[0].id)).status, 403)
    assert.deepEqual((await get(root)).resources, editing.resources)
    assert.equal((await get(root)).chapters[0].content, editing.chapters[0].content)
  }
})

test('入队申请可以跳转至同一人的公开档案和活动，不泄露管理目录字段', async (t) => {
  const { get, guest } = await preview(t)
  const team = (await get('/api/team')).find((team) => team.name === '墨线工作台')
  const requests = await get('/api/team/' + team.id + '/requests')
  assert.equal(requests.length, 2)
  for (const { user } of requests) {
    const path = '/api/users/' + user.id
    const profile = await (await guest(path)).json()
    assert.equal(profile.id, user.id)
    assert.equal(profile.userName, user.userName)
    assert.equal(profile.role, 'Student')
    assert.deepEqual(profile.taughtCourses, [])
    for (const key of ['email', 'stdNumber', 'realName', 'studentGroups', 'ip', 'phone']) assert.equal(key in profile, false)
    const activity = await get(path + '/activity')
    const overview = await get(path + '/overview?window=365d')
    assert.equal(activity.length, 365)
    assert.equal(activity.reduce((sum, day) => sum + day.total, 0), overview.metrics.solved)
    assert.deepEqual((await get(path + '/history')).items, [])
  }
})

test('混合赛归档仅在演示管理目录可读，计分、报名与已回收的队伍环境相互对应', async (t) => {
  const { get, guest, member } = await preview(t)
  const list = await get('/api/edit/games')
  const archive = list.data.find((event) => event.gameType === 'Mixed')
  assert.equal(archive.hidden, true)
  assert.ok(archive.end < Date.now())
  const { id } = archive
  const publicList = await get('/api/game')
  assert.equal(publicList.total, 2)
  assert.ok(publicList.data.every((event) => event.id !== id))
  assert.equal((await guest('/api/game/' + id)).status, 404)
  assert.equal((await member('/api/game/' + id)).status, 404)
  const teams = (await get('/api/game/' + id + '/participations')).map(({ team }) => team)
  const scores = '/api/admin/awdp/games/' + id
  const lab = '/api/admin/pentest/games/' + id + '/teamlab'
  for (const path of [
    ...['services', 'status', 'instances', 'scoreboard', 'attacklogs', 'patches'].map((name) => scores + '/' + name),
    lab, lab + '/assets', lab + '/releases', lab + '/targets',
  ]) {
    assert.equal((await guest(path)).status, 401)
    assert.equal((await member(path)).status, 200)
    assert.equal((await member(path, 'POST')).status, 405)
  }
  const board = await get(scores + '/scoreboard')
  assert.equal(board.length, teams.length)
  for (const row of board) {
    assert.equal(teams.find((team) => team.id === row.teamId).name, row.teamName)
    assert.equal(row.totalScore, row.ctfScore + row.slaScore)
  }
  const { binding, rollout } = await get(lab)
  assert.equal(binding.activeReleaseId, null)
  assert.equal(rollout.desiredAccessOpen, false)
  const targets = (await get(lab + '/targets')).items
  assert.equal(targets.length, teams.length)
  assert.deepEqual(targets.map((item) => item.displayName).sort(), teams.map((team) => team.name).sort())
  assert.ok(targets.every((item) => item.status === 'destroyed' && !item.runtimeId))
  assert.equal((await get('/api/teamlab/connection')).configured, false)
})
