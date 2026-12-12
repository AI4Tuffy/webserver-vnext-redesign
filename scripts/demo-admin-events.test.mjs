import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createDemoEvents } from './demo-admin-events.mjs'
import { createDemoDirectory } from './demo-admin-people.mjs'
import { mainTeamId } from './demo-seed-dossier.mjs'
import { questions } from './demo-seed-content.mjs'

const fixture = (file) => readFileSync(new URL('./demo-data/' + file, import.meta.url))
const source = JSON.parse(fixture('solve-journal-game.json'))
const now = source.start + 86_400_000
const game = {
  info: { ...source, id: 1, limit: 4 },
  ownTeam: source.rankings.find((row) => row.id === mainTeamId),
  source,
  attachments: new Map([[3, fixture('route-postcards.csv')]]),
  scoreboard: {
    items: source.rankings,
    challenges: {
      sample: source.challenges.map((row) => ({
        ...row, solved: source.rankings.filter((team) => team.solvedChallenges.some((solve) => solve.id === row.id)).length,
      })),
    },
  },
}
const context = {
  now, game, practice: JSON.parse(fixture('practice.json')),
  profile: { userId: 'demo-user', userName: '演示用户', email: 'excluded', phone: 'excluded' },
}
const directory = createDemoDirectory(context)
const events = createDemoEvents({ ...context, directory })
const request = (path) => events(new URL(path, 'http://localhost'))
async function get(path) {
  const response = request(path)
  assert.equal(response?.status, 200, path)
  return response.json()
}

test('管理目录保留选手赛事，按关键字、赛制和状态筛选后稳定分页', async () => {
  const list = await get('/api/edit/games')
  const first = await get('/api/edit/games?count=3')
  const last = await get('/api/edit/games?count=3&skip=3')
  assert.equal(list.total, 6)
  assert.equal(last.length, 3)
  assert.deepEqual([...first.data, ...last.data], list.data)
  assert.deepEqual(list.data.filter((item) => !item.hidden).map((item) => item.id), [1, 879510])
  assert.equal(list.data[0].title, source.title)
  assert.equal(list.data.find((row) => row.id === 879510).title, '纸上观测 · 秋季协作赛')
  assert.deepEqual((await get('/api/edit/games?type=Mixed&status=ended')).data.map((row) => row.id), [5])
  assert.equal((await get('/api/edit/games?q=理论&type=Theory&count=1&skip=1')).data[0].id, 4)
  assert.equal((await get('/api/edit/games?type=Theory&status=running')).data[0].id, 2)
  assert.equal((await get('/api/edit/games?status=scheduled')).data[0].id, 3)
  assert.equal((await get('/api/edit/games?status=ended')).total, 3)
  assert.equal((await get('/api/edit/games?skip=6')).length, 0)
  for (const query of ['count=0', 'count=1.5', 'skip=-1', 'count=NaN']) {
    assert.equal(request('/api/edit/games?' + query).status, 400)
  }
})

test('比赛信息、阶段、报名、赛区与公告相互对应，成员信息只包含展示字段', async () => {
  for (const info of (await get('/api/edit/games')).data) {
    const prefix = '/api/edit/games/' + info.id
    assert.deepEqual(await get(prefix), info)
    assert.equal('rankings' in info || 'challenges' in info || 'inviteCode' in info, false)
    const phases = await get('/api/v1/phases/' + info.id)
    assert.equal(phases[0].startTime, info.start)
    assert.equal(phases.at(-1).endTime, info.end)
    assert.ok(phases.every((row) => row.gameId === info.id && row.startTime < row.endTime))
    phases.slice(1).forEach((row, index) => assert.equal(row.startTime, phases[index].endTime))
    const activity = info.gameType === 'Mixed' ? [false, true, false] : Array(2).fill(info.gameType === 'Jeopardy')
    assert.deepEqual(phases.map((row) => row.ctfEnabled), activity)
    const divisions = await get(prefix + '/divisions')
    const applicants = await get('/api/game/' + info.id + '/participations')
    assert.ok(applicants.some((row) => row.status === 'Accepted'))
    for (const { team, divisionId, registeredMembers } of applicants) {
      assert.ok(!divisionId || divisions.some((division) => division.id === divisionId))
      assert.deepEqual(registeredMembers, team.members.map((member) => member.userId))
      assert.ok(team.members.every((member) => !('email' in member || 'phone' in member)))
    }
    const notices = await get(prefix + '/notices')
    assert.ok(notices.length > 0 && notices.every((row) => row.time <= now && row.values[0]))
  }
})

test('赛题列表与编辑详情共用题号、分值和真实本地附件，未配置判题与实例', async () => {
  for (const id of [1, 3, 5, 879510]) {
    const prefix = '/api/edit/games/' + id + '/challenges'
    const rows = await get(prefix)
    assert.ok(rows.length > 0)
    for (const row of rows) {
      const detail = await get(prefix + '/' + row.id)
      assert.equal(detail.title, row.title)
      assert.equal(detail.originalScore, row.originalScore)
      assert.ok(detail.content)
      assert.deepEqual(detail.flags, [])
      assert.equal(detail.testContainer, null)
      assert.equal('flagTemplate' in detail, false)
    }
  }
  const postcard = await get('/api/edit/games/1/challenges/3')
  assert.equal(postcard.attachment.url, '/api/game/1/challenges/3/attachments/route-postcards.csv')
  assert.equal(postcard.attachment.fileSize, game.attachments.get(3).byteLength)
  assert.equal(postcard.hints.length, 1)
  assert.equal(postcard.acceptedCount, game.scoreboard.challenges.sample.find((row) => row.id === 3).solved)
})

test('理论试卷复用同源题目，只将已交卷的最高分计入各队排名', async () => {
  for (const id of [2, 4, 5]) {
    const prefix = '/api/admin/theory/games/' + id
    const paper = await get(prefix + '/paper')
    assert.equal(paper.gameId, id)
    assert.deepEqual(paper.questions.map((row) => row.sourceQuestionId), questions.slice(0, 3).map((row) => row.id))
    assert.equal(paper.totalScore, paper.questions.reduce((sum, row) => sum + row.score, 0))
    const teams = await get('/api/game/' + id + '/participations')
    const { submissions, scoreboard } = await get(prefix + '/results')
    assert.equal(submissions.some((row) => row.status === 'Draft'), id === 2)
    assert.ok(submissions.every((row) => row.maxScore === paper.totalScore && row.updatedAt <= now))
    assert.equal(scoreboard.length, teams.filter((entry) => entry.status === 'Accepted').length)
    for (const [index, item] of scoreboard.entries()) {
      assert.equal(item.rank, index + 1)
      const scores = submissions.filter((row) => row.teamId === item.teamId && row.submittedAt).map((row) => row.score)
      assert.equal(item.score, Math.max(...scores))
    }
  }
})

test('未知比赛或赛题返回 404，正式业务、写入动作及其他管理模块路径不被接管', () => {
  for (const path of ['/api/edit/games/999', '/api/edit/games/1/challenges/999', '/api/admin/theory/games/1/paper'])
    assert.equal(request(path).status, 404)
  for (const path of [
    '/api/game/1', '/api/edit/games/1/challenges/3/container', '/api/admin/theory/games/2/results/recalculate',
    '/api/edit/games/1/notices/2', '/api/admin/theory/questions', '/api/edit/games/1/export',
    '/api/admin/awdp/games/5/start', '/api/awdp/games/5/status', '/api/admin/awdp/games/1/services',
    '/api/admin/pentest/games/5/teamlab/prepare', '/api/admin/pentest/games/1/teamlab', '/api/game/5',
  ]) assert.equal(request(path), null)
})

test('结业展按原名册分组，理论答卷和四份展品对应各自的阶段与成绩', async () => {
  const game = await get('/api/edit/games/5')
  assert.ok(game.hidden && game.end < now)
  const [exam] = await get('/api/v1/phases/5')
  const teams = await get('/api/game/5/participations')
  assert.deepEqual(teams.map((row) => row.divisionId), [1, 2, 3])
  const results = await get('/api/admin/theory/games/5/results')
  assert.equal(results.submissions.length, 8)
  for (const { id, status, team, registeredMembers } of teams) {
    assert.equal(status, 'Accepted')
    const source = directory.teams.find((row) => row.id === team.id)
    assert.equal(team.name, source.name)
    assert.deepEqual(registeredMembers, source.members.map((member) => member.id))
    const papers = results.submissions.filter((row) => row.participationId === id)
    assert.deepEqual(papers.map((row) => row.userId), registeredMembers)
    assert.ok(papers.every((row) => row.submittedAt >= exam.startTime && row.submittedAt < exam.endTime))
  }
  const tasks = await get('/api/edit/games/5/challenges')
  const original = await get('/api/edit/games/879510/challenges')
  assert.deepEqual(tasks.map((row) => row.title), original.map((row) => row.title))
  const details = await Promise.all(tasks.map((item) => get('/api/edit/games/5/challenges/' + item.id)))
  assert.deepEqual(details.map((row) => row.acceptedCount), [3, 3, 2, 1])
  const board = await get('/api/admin/awdp/games/5/scoreboard')
  assert.deepEqual(board.map((row) => row.teamId), results.scoreboard.map((row) => row.teamId))
  assert.equal(board.reduce((sum, row) => sum + row.ctfScore, 0),
    details.reduce((sum, row) => sum + row.originalScore * row.acceptedCount, 0))
})

test('展示榜只按课堂出勤计分，轮次结束后不返回可用实例、服务配置或活动日志', async () => {
  const root = '/api/admin/awdp/games/5'
  const teams = await get('/api/game/5/participations')
  const game = await get('/api/edit/games/5')
  const status = await get(root + '/status')
  assert.equal(status.status, 'Finished')
  assert.equal(status.currentRound, 3)
  assert.equal(status.roundStartTime + (status.attackPhaseMinutes + status.patchPhaseMinutes) * 60_000, game.end)
  const services = await get(root + '/services')
  const groups = await get(root + '/instances')
  assert.equal(services.length, 2)
  assert.deepEqual(groups.map((row) => row.serviceId), services.map((row) => row.id))
  for (const service of services) {
    assert.equal(service.totalRounds, status.currentRound)
    assert.ok(!Object.keys(service).some((key) => /image|port|script|entrypoint|flag/i.test(key)))
  }
  for (const group of groups) {
    assert.deepEqual(group.teamStatuses.map((row) => row.teamId), teams.map((row) => row.team.id))
    assert.ok(group.teamStatuses.every((row) => row.serviceId === group.serviceId && row.serviceName === group.serviceName))
    assert.ok(group.teamStatuses.every((row) => !row.isRunning && !row.canManage && !row.ipAddress && !row.port))
  }
  const scores = await get(root + '/scoreboard')
  assert.deepEqual(scores.map((row) => row.rank), [1, 2, 3])
  assert.deepEqual(scores.map((row) => row.awdpScore), [60, 50, 40])
  assert.ok(scores.every((row) => row.awdpScore === row.slaScore && row.totalScore === row.ctfScore + row.awdpScore))
  assert.ok(scores.every((row) => !row.attackScore && !row.patchScore && !row.penaltyScore))
  for (const path of ['/attacklogs', '/patches'])
    assert.deepEqual(await get(root + path + '?skip=0&count=100'), { data: [], length: 0, total: 0 })
})

test('TeamLab 归档按队伍翻页，所有环境均已回收，版本及资产只保留展示标签', async () => {
  const root = '/api/admin/pentest/games/5/teamlab'
  const game = await get('/api/edit/games/5')
  const teams = await get('/api/game/5/participations')
  const { binding, rollout } = await get(root)
  assert.equal(binding.activeReleaseId, null)
  assert.equal(rollout.status, 'completed')
  assert.equal(rollout.desiredAccessOpen, false)
  assert.equal(rollout.counts.accessOpen, 0)
  assert.equal(rollout.counts.total, teams.length)
  assert.equal(rollout.counts.destroyed, teams.length)
  const assets = await get(root + '/assets')
  const [release] = await get(root + '/releases')
  assert.equal(release.assetCount, assets.length)
  assert.equal(release.networkCount, 0)
  assert.equal(release.topologyId, binding.topologyId)
  assert.ok(release.publishedAt < game.start)
  assert.deepEqual(binding.objectives.map((row) => row.assetKey), assets.map((row) => row.id))
  assert.ok(binding.objectives.every((row) => !row.visible && !('staticFlag' in row || 'flagTemplate' in row)))
  const first = await get(root + '/targets?limit=2')
  assert.equal(first.items.length, 2)
  const last = await get(root + '/targets?limit=2&after=' + first.nextCursor)
  assert.equal(last.nextCursor, null)
  const rows = [...first.items, ...last.items]
  assert.deepEqual(rows, (await get(root + '/targets')).items)
  assert.deepEqual(rows.map((row) => row.externalSubject), teams.map((row) => 'team:' + row.team.id))
  assert.deepEqual(rows.map((row) => row.displayName), teams.map((row) => row.team.name))
  assert.ok(rows.every((row) => row.status === 'destroyed' && row.runtimeId === null))
  assert.ok(rows.every((row) => row.updatedAt > game.end && row.updatedAt <= now))
  for (const query of ['limit=0', 'limit=1.5', 'after=unknown'])
    assert.equal(request(root + '/targets?' + query).status, 400)
})
