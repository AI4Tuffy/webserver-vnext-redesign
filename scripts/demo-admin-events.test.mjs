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
const events = createDemoEvents({ ...context, directory: createDemoDirectory(context) })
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
  assert.equal(list.total, 5)
  assert.equal(last.length, 2)
  assert.deepEqual([...first.data, ...last.data], list.data)
  assert.deepEqual(list.data.filter((item) => !item.hidden).map((item) => item.id), [1, 879510])
  assert.equal(list.data[0].title, source.title)
  assert.equal(list.data.at(-1).title, '纸上观测 · 秋季协作赛')
  assert.equal((await get('/api/edit/games?q=理论&type=Theory&count=1&skip=1')).data[0].id, 4)
  assert.equal((await get('/api/edit/games?type=Theory&status=running')).data[0].id, 2)
  assert.equal((await get('/api/edit/games?status=scheduled')).data[0].id, 3)
  assert.equal((await get('/api/edit/games?status=ended')).total, 2)
  assert.equal((await get('/api/edit/games?skip=5')).length, 0)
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
    assert.equal(phases[0].endTime, phases[1].startTime)
    assert.ok(phases.every((row) => row.gameId === info.id && row.ctfEnabled === (info.gameType === 'Jeopardy')))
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
  for (const id of [1, 3, 879510]) {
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
  for (const id of [2, 4]) {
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
  ]) assert.equal(request(path), null)
})
