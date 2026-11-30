import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createSeedGateway } from './demo-seed.mjs'

async function environment(t) {
  const fixture = {
    courses: [],
    posts: [],
    teams: [],
    status: 200,
    writes: [],
    activity: [],
    admin: randomUUID(),
    student: randomUUID(),
  }
  async function start(handler) {
    const server = createServer(handler)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(
      () =>
        new Promise((resolve) => {
          server.close(resolve)
          server.closeAllConnections()
        })
    )
    return 'http://127.0.0.1:' + server.address().port
  }
  const base = '/api/training/courses'
  const target = await start(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    function reply(data, status = 200) {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    const id = req.headers.cookie
    if (path === '/api/account/profile')
      return [fixture.admin, fixture.student].includes(id)
        ? reply({ userId: id, role: id === fixture.admin ? 'Admin' : 'Student' })
        : reply({}, 401)
    if (path === '/api/posts' || path === '/api/posts/latest') return reply(fixture.posts, fixture.status)
    if (!id) return reply({}, 401)
    if (path === base) return reply(fixture.courses, fixture.status)
    if (path === base + '/overview') return reply({ activity: fixture.activity }, fixture.status)
    if (path === '/api/team') return reply(fixture.teams)
    if (req.method !== 'GET') {
      let data = ''
      for await (const chunk of req) data += chunk
      fixture.writes.push({ path, data })
      return reply({ upstream: true })
    }
    return reply({ upstream: true, path })
  })
  const server = createSeedGateway(target)
  const preview = await start(server.request)
  const request = (path, { method = 'GET', data, user = fixture.admin } = {}) =>
    fetch(preview + path, {
      method,
      headers: { ...(user ? { cookie: user } : {}), 'content-type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  return { base, fixture, request }
}

test('空演示库支持直接进课程、下载、隔离草稿、交卷、重做和章节确认', async (t) => {
  const { base, fixture, request } = await environment(t)
  const course = await (await request(base + '/1')).json()
  assert.equal(course.totalChapterCount, 3)
  assert.equal(course.canEdit, false)
  assert.equal((await (await request(base)).json()).length, 4)
  assert.match(await (await request(course.resources[0].downloadUrl)).text(), /step,action/)
  const path = base + '/1/chapters/2/theory'
  const paper = await (await request(path)).json()
  assert.equal(paper.questions.length, 3)
  assert(!paper.questions.some((q) => q.answerIndexes))
  const data = {
    answers: [
      { paperQuestionId: 1, selectedIndexes: [1] },
      { paperQuestionId: 2, selectedIndexes: [2, 0] },
    ],
  }
  const draft = await (await request(path + '/draft', { method: 'PUT', data })).json()
  assert.equal(draft.answers.length, 2)
  assert.deepEqual((await (await request(path, { user: fixture.student })).json()).answers, [])
  assert.equal(
    (
      await request(path + '/draft', {
        method: 'PUT',
        data: { answers: [{ paperQuestionId: 1, selectedIndexes: [99] }] },
      })
    ).status,
    400
  )
  assert.equal((await request(base + '/1/chapters/2/complete', { method: 'POST' })).status, 400)
  const submitted = await (await request(path + '/submit', { method: 'POST', data })).json()
  assert.equal(submitted.score, 10)
  assert.equal(submitted.status, 'Submitted')
  assert(submitted.passed)
  assert.equal(submitted.questions[0].answerIndexes[0], 1)
  assert.equal((await request(path + '/draft', { method: 'PUT', data })).status, 409)
  assert.equal((await request(base + '/1/chapters/2/complete', { method: 'POST' })).status, 200)
  assert.equal((await (await request(base + '/1')).json()).completedChapterCount, 2)
  const retry = await (await request(path + '/retry', { method: 'POST' })).json()
  assert.equal(retry.attemptNumber, 2)
  assert.deepEqual(retry.answers, [])
  assert.equal((await request('/api/admin/training/courses/1', { method: 'PUT', data: {} })).status, 403)
  assert.equal((await request(path + '/submit', { method: 'POST', data, user: null })).status, 401)
  assert.equal(fixture.writes.length, 0)
  const publicRows = await (await request(base, { user: null })).json()
  const memberRows = await (await request(base)).json()
  assert.equal(publicRows[0].id, memberRows[0].id)
  assert(memberRows[0].id > 10000)
  assert.equal((await request(base + '/1', { user: null })).status, 401)
  const pic = await request(course.coverUrl)
  assert.equal(pic.headers.get('content-type'), 'image/svg+xml')
  assert.match(await pic.text(), /<svg/)
})

test('保留旧数据、冲突 ID、后端异常、公告详情与稀疏活动', async (t) => {
  const { base, fixture, request } = await environment(t)
  fixture.courses = [
    { id: 1, title: '上游课程', canLearn: false },
    { id: 881001, title: '重号课程', canLearn: false },
  ]
  const list = await (await request(base)).json()
  assert.equal(list.length, 6)
  assert.equal(new Set(list.map((c) => c.id)).size, 6)
  assert((await (await request(base + '/1')).json()).upstream)
  const overview = await (await request(base + '/overview')).json()
  assert(overview.activity.length >= 119)
  assert(new Set(overview.activity.map((v) => v.studyActions)).size >= 5)
  assert(overview.activity.some((v) => v.studyActions >= 10))
  assert((await (await request(base + '/check-in', { method: 'POST' })).json()).checkedInToday)
  fixture.posts = [{ id: 'ade10001', title: 'Original note', time: 1 }]
  const posts = await (await request('/api/posts')).json()
  const pinned = posts.find((p) => p.isPinned)
  assert.notEqual(pinned.id, fixture.posts[0].id)
  assert.equal(posts.length, 4)
  assert.match((await (await request('/api/posts/' + pinned.id)).json()).content, /###/)
  fixture.courses = [...fixture.courses, { id: 3 }, { id: 4 }]
  assert.deepEqual(await (await request(base)).json(), fixture.courses)
  fixture.posts = Array.from({ length: 3 }, (_, i) => ({ id: 'listed' + i, title: '现有公告' + i }))
  assert.deepEqual(await (await request('/api/posts')).json(), fixture.posts)
  for (const status of [400, 500]) {
    fixture.status = status
    assert.equal((await request(base)).status, status)
    assert.equal((await request('/api/posts')).status, status)
  }
})

test('本地战队审核更新名册，上游邀请码转发请求体', async (t) => {
  const { fixture, request } = await environment(t)
  assert.equal((await request('/api/team', { user: null })).status, 401)
  const rows = await (await request('/api/team')).json()
  const main = rows.find((team) => team.members.length === 4)
  const path = '/api/team/' + main.id
  const pending = await (await request(path + '/requests')).json()
  assert.equal(pending.length, 2)
  assert.equal((await request(path + '/requests', { user: fixture.student })).status, 403)
  assert.equal(
    (await request(path + '/requests/' + pending[0].id, { method: 'POST', data: { accepted: true } })).status,
    200
  )
  assert.equal((await (await request(path)).json()).members.length, 5)
  const value = randomUUID()
  assert((await (await request('/api/team/accept', { method: 'POST', data: value })).json()).upstream)
  assert.equal(JSON.parse(fixture.writes[0].data), value)
})
