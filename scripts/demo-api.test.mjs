import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createDemoApi, demoAccount } from './demo-api.mjs'
import { createSeedGateway } from './demo-seed.mjs'

async function serve(t, handler) {
  const server = createServer(handler).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => {
    server.close(resolve)
    server.closeAllConnections()
  }))
  return 'http://127.0.0.1:' + server.address().port
}

async function preview(t, account = demoAccount) {
  const target = await serve(t, createDemoApi())
  const origin = await serve(t, createSeedGateway(target).request)
  const guest = (path) => fetch(origin + path)
  const login = await fetch(origin + '/api/account/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(account),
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

test('内置预览允许简写登录同一个演示账户', async (t) => {
  const { get } = await preview(t, { userName: 'demo', password: 'demo' })
  assert.equal((await get('/api/account/profile')).userName, demoAccount.userName)
})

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

test('时钟校对在当前会话内排队和开放观测页，支持延期和关闭，仍不判题', async (t) => {
  const { get, guest, member } = await preview(t)
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const route = '/api/exercise/14'
  const action = route + '/container'
  const journal = route + '/journal'
  const { context } = await get(route)
  assert.equal(context.instanceEntry, null)
  assert.equal((await member(journal)).status, 404)
  assert.equal((await member(action, 'POST')).status, 202)
  assert.equal((await get(route)).queue.peopleAhead, 1)
  assert.equal((await member(journal)).status, 409)
  now += 2600
  assert.equal((await get(route)).context.instanceEntryStatus, 'Pending')
  now += 2500
  const ready = (await get(route)).context
  assert.equal(ready.url, context.url)
  assert.equal(new URL(ready.instanceEntry).pathname, journal)
  assert.equal((await guest(journal)).status, 401)
  assert.match(await (await member(journal)).text(), /B 站值班记录/)
  assert.equal((await member(action + '/extend', 'POST')).status, 204)
  assert.equal((await get(route)).context.closeTime, ready.closeTime + 900000)
  assert.equal((await member(action, 'DELETE')).status, 204)
  assert.equal((await member(journal)).status, 404)
  assert.equal((await member(route + '/flag', 'POST')).status, 503)
  assert.equal((await member(action, 'POST')).status, 202)
  now += 31 * 60000
  assert.equal((await get(route)).context.instanceEntry, null)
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
  const tagged = await get(path + '?Tags=字母表&Sources=Exercise')
  assert.deepEqual(tagged.items.map((item) => item.title), ['纸上的移位'])
  assert.equal((await get(path + '?Tags=字母表&Categories=Misc')).total, 0)
  assert.equal((await get(path + '?Sources=Training')).total, 0)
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
  assert.equal(page.enabledCount, 16)
  assert.equal(page.containerCount, 1)
  assert.equal(new Set(page.items.map((row) => row.id)).size, page.enabledCount)
  assert.deepEqual(page.items, await get('/api/exercise'))
  const completed = await get('/api/exercise/page?Solved=true')
  assert.equal(completed.total, 2)
  assert.deepEqual(completed.items, page.items.filter((row) => row.solved))
  const remaining = await get('/api/exercise/page?Solved=false')
  assert.deepEqual(remaining.items, page.items.filter((row) => !row.solved))
  assert.equal(page.items.filter((row) => row.submissionCount === 0).length, 5)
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

test('信号手记末章的选做实验可分别读取，采样附件沿用已登录的练习下载地址', async (t) => {
  const { get, member } = await preview(t)
  const course = '/api/training/courses/1'
  const chapter = await get(course + '/chapters/3')
  assert.equal(chapter.challenges.length, 3)
  assert.equal(chapter.completionPolicy.requiredChallengeCount, 0)
  for (const lab of chapter.challenges) {
    const item = await get(course + '/challenges/' + lab.exerciseChallengeId + '?chapterId=3')
    assert.equal(item.title, lab.title)
    assert.ok(item.content)
    if (lab.hasAttachment) assert.equal((await member(item.context.url)).status, 200)
  }
  assert.ok(chapter.challenges[0].hasAttachment)
})
