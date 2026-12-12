import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createDemoResources } from './demo-admin-resources.mjs'

const now = Date.UTC(2026, 11, 12, 12, 34)
const load = (name) => JSON.parse(readFileSync(new URL('./demo-data/' + name + '.json', import.meta.url), 'utf8'))
const source = load('solve-journal-game')
const practice = load('practice').map(({ id, category, title }) => ({ id, category, title }))
const profile = { userId: 'demo-user', userName: '演示管理员', privateData: 'not-for-display' }
const game = { info: { id: 1, title: source.title }, source, scoreboard: { items: source.rankings } }

function preview() {
  const serve = createDemoResources({ now, game, practice, profile })
  const request = (path) => serve(new URL(path, 'http://localhost'))
  async function get(path) {
    const response = request(path)
    assert.equal(response?.status, 200, path)
    return response.json()
  }
  return { request, get }
}

test('模板按系统、类型和关键词先筛选再分页，详情与列表一致，运维入口关闭', async () => {
  const { get } = preview()
  const path = '/api/v1/image-templates'
  const all = await get(path)
  assert.deepEqual(new Set(all.items.map((row) => row.status)), new Set([0, 1, 2, 3]))
  const docker = all.items.filter((row) => row.osType === 0 && row.imageType === 0)
  const second = await get(path + '?imageType=0&osType=0&pageSize=1&page=2')
  assert.equal(second.total, docker.length)
  assert.deepEqual(second.items, [docker[1]])
  assert.deepEqual((await get(path + '?search=ARENA')).items, second.items)
  assert.equal((await get(path + '?search=missing')).total, 0)
  const [failed] = (await get(path + '?status=2')).items
  assert.ok(failed.errorMessage)
  assert.deepEqual(await get(path + '/' + failed.id), failed)
  assert.equal((await get(path + '/docker-registry')).enabled, false)
  for (const item of all.items) {
    const remote = await get(path + '/' + item.id + '/remote-access')
    assert.equal(remote.enabled, false)
    assert.equal(remote.hasCredential, false)
    assert.equal(remote.username, null)
    assert.equal(item.canManage, false)
  }
})

test('节点清单、运行资源、已分配容量、业务题目与兼容容器列表相符', async () => {
  const { get } = preview()
  const nodes = await get('/api/v1/nodes')
  const legacy = (await get('/api/admin/instances')).data
  const active = []
  for (const node of nodes) {
    const path = '/api/v1/nodes/' + node.id
    assert.equal((await get(path)).name, node.name)
    const current = await get(path + '/resources?status=active&pageSize=50')
    const history = await get(path + '/resources?status=history&pageSize=50')
    assert.equal(current.runningCount, current.total)
    assert.equal(current.containerCount, node.allocatedContainers)
    assert.equal(current.vmCount, node.allocatedVms)
    assert.equal(history.runningCount, 0)
    assert.ok(history.items.every((item) => !item.isActive && item.startedAt < item.stoppedAt && item.stoppedAt <= now))
    assert.ok(
      current.items.every((item) => item.isActive && !item.entry && item.startedAt < now && item.expectedStopAt > now)
    )
    const all = await get(path + '/resources?pageSize=50')
    assert.equal(all.total, current.total + history.total)
    const page = await get(path + '/resources?pageSize=2&page=2')
    assert.deepEqual(page.items, all.items.slice(2, 4))
    const vms = await get(path + '/resources?type=vm&status=active')
    assert.equal(vms.total, node.currentVms)
    assert.ok(vms.items.every((item) => item.kind === 'vm'))
    active.push(...current.items)
  }
  assert.ok(active.length > 20)
  assert.equal(new Set(active.map((item) => item.id)).size, active.length)
  assert.deepEqual(new Set(active.map((item) => item.kind)), new Set(['container', 'vm', 'teamlab', 'pentest']))
  for (const row of active) {
    const pool = row.gameId ? source.challenges : practice
    assert.equal(pool.find((q) => q.id === row.challengeId).title, row.challengeTitle)
    if (row.teamId) assert.equal(source.rankings.find((team) => team.id === row.teamId).name, row.teamName)
  }
  assert.deepEqual(
    new Set(legacy.map((item) => item.containerGuid)),
    new Set(active.filter((row) => row.gameId && row.kind === 'container').map((row) => row.id))
  )
})

test('负载时间轴严格按三档间隔取样，离线后保留缺口，长时间运行仍可读到演示心跳', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now })
  const { get } = preview()
  const root = '/api/v1/nodes/metrics/history?range='
  for (const [range, size, step] of [
    ['1h', 60, 60],
    ['24h', 288, 300],
    ['7d', 336, 1800],
  ]) {
    const { fromUtc, toUtc, intervalSeconds, points } = await get(root + range)
    assert.equal(points.length, size)
    assert.equal(intervalSeconds, step)
    assert.equal(toUtc - fromUtc, size * step * 1000)
    points.forEach((p, i) => {
      assert.equal(p.timestamp, fromUtc + i * step * 1000)
      assert.ok(p.cpuLoad >= 0 && p.cpuLoad <= 1 && p.memoryLoad >= 0 && p.memoryLoad <= 1)
      assert.ok(p.nodeCount > 0 && p.sampleCount > 0)
    })
  }
  const lost = (await get('/api/v1/nodes')).find((node) => node.status === 2)
  const offline = await get(root + '1h&nodeId=' + lost.id)
  assert.ok(offline.points.every((row) => row.cpuLoad === null && row.memoryLoad === null && row.sampleCount === 0))
  t.mock.timers.tick(45 * 60_000)
  const nodes = await get('/api/v1/nodes')
  assert.ok(nodes.some((node) => Date.now() - node.lastHeartbeat < 60_000))
  const live = await get('/api/v1/nodes/1/resources?status=active')
  assert.ok(live.items.every((item) => item.expectedStopAt > Date.now()))
})

test('使用相同任务验证两种队列分页、筛选与详情，关联日志保留失败说明和同一对象', async () => {
  const { get } = preview()
  const targets = '/api/v1/deployment-targets'
  const queue = '/api/v1/deployment-queue'
  const first = await get(queue)
  const next = await get(queue + '?cursor=' + first.nextCursor)
  assert.deepEqual((await get(targets + '?page=2')).items, next.items)
  const all = [...first.items, ...next.items]
  assert.equal(new Set(all.map((task) => task.id)).size, (await get(targets)).total)
  for (const status of ['pending', 'scheduling', 'scheduled', 'running', 'completed', 'failed', 'cancelled']) {
    const page = await get(targets + '?status=' + status)
    assert.ok(page.items.length)
    assert.ok(page.items.every((task) => task.statusKey === status))
    assert.deepEqual((await get(queue + '?status=' + status)).items, page.items)
    assert.deepEqual(await get(targets + '/' + page.items[0].id), await get(queue + '/' + page.items[0].id))
  }
  for (const task of all) {
    const logs = await get('/api/admin/logs?correlationId=' + task.correlationId)
    assert.ok(logs.items.length)
    assert.ok(
      logs.items.every((row) => row.deploymentTicketId === task.ticketId && row.workerNodeId === task.targetNodeId)
    )
    if (task.statusKey === 'failed') {
      assert.equal(logs.items[0].errorCode, task.errorCode)
      assert.equal(logs.items[0].msg, task.errorMessage)
      assert.equal(logs.items[0].outcome, 'Failed')
    }
  }
})

test('历史日志支持游标、偏移和精确关联筛选，未知关联返回空页', async () => {
  const { get } = preview()
  const root = '/api/admin/logs'
  const first = await get(root)
  const next = await get(root + '?cursor=' + first.nextCursor)
  assert.equal(first.items.length, 50)
  assert.ok(next.items.length)
  assert.deepEqual(next, await get(root + '?skip=50'))
  const all = [...first.items, ...next.items]
  assert.equal(new Set(all.map((row) => row.id)).size, all.length)
  assert.ok(all.every((row, index) => !index || all[index - 1].time >= row.time))
  assert.doesNotMatch(JSON.stringify(all), /not-for-display/)
  const errors = (await get(root + '?level=Error')).items
  assert.deepEqual(
    errors,
    all.filter((row) => row.level === 'Error')
  )
  const event = errors.find((row) => row.deploymentTicketId)
  const params = new URLSearchParams()
  for (const key of [
    'correlationId',
    'workerNodeId',
    'deploymentTicketId',
    'eventCode',
    'resourceType',
    'resourceId',
  ]) {
    params.set(key, event[key])
    assert.deepEqual(
      (await get(root + '?count=100&' + key + '=' + event[key])).items,
      all.filter((row) => row[key] === event[key])
    )
  }
  assert.deepEqual((await get(root + '?' + params)).items, [event])
  assert.deepEqual(await get(root + '?workerNodeId=missing'), { items: [], nextCursor: null })
})

test('错误编号和分页不产生成功结果，业务、流和变更路径交还外层', () => {
  const { request } = preview()
  for (const path of [
    '/api/v1/nodes/9',
    '/api/v1/nodes/9/resources',
    '/api/v1/image-templates/99',
    '/api/v1/deployment-targets/unknown',
    '/api/v1/nodes/metrics/history?nodeId=99',
  ]) {
    assert.equal(request(path).status, 404, path)
  }
  for (const path of [
    '/api/v1/nodes/metrics/history?range=30d',
    '/api/v1/nodes/1/resources?page=-1',
    '/api/v1/image-templates?pageSize=0',
    '/api/v1/deployment-queue?cursor=bad',
    '/api/admin/logs?count=1.5',
  ]) {
    assert.equal(request(path).status, 400, path)
  }
  for (const path of [
    '/api/game',
    '/api/admin/users',
    '/hub/admin',
    '/api/v1/nodes/1/sync-agent',
    '/api/v1/image-templates/register-docker',
    '/api/v1/deployment-queue/demo-004/cancel',
  ]) {
    assert.equal(request(path), null, path)
  }
})
