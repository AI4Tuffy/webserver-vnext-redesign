import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createDemoDirectory, createDemoPeople } from './demo-admin-people.mjs'
import { clockworkCaptain, dossierMembers, mainTeamId } from './demo-seed-dossier.mjs'

const now = Date.UTC(2026, 11, 12, 12)
const profile = {
  userId: '52f1d535-8a49-4359-a8a1-8d3127aa21d0',
  userName: 'demo-admin',
  realName: '演示管理员',
  role: 'Admin',
  bio: '本地演示账户',
  email: null,
  phone: null,
  stdNumber: null,
  avatar: null,
}
const source = JSON.parse(readFileSync(new URL('./demo-data/solve-journal-game.json', import.meta.url), 'utf8'))
const game = {
  info: { title: source.title },
  ownTeam: source.rankings.find((row) => row.id === mainTeamId),
  scoreboard: { items: source.rankings },
}
const people = createDemoPeople(createDemoDirectory({
  now,
  profile: { ...profile, privateField: 'not-public' },
  game,
  practice: [{ title: '读图练习', attachment: 'not-public' }, { title: '未公开练习', isEnabled: false }],
}))
const request = (path) => people(new URL('/api/admin/' + path, 'https://demo.invalid'))

async function read(path) {
  const response = request(path)
  assert.equal(response.status, 200)
  const data = await response.json()
  assert.doesNotMatch(JSON.stringify(data), /not-public|未公开练习/)
  return data
}

test('用户与战队都按筛选后总量分页，空页、无效参数和搜索边界分开处理', async () => {
  for (const path of ['users', 'teams']) {
    const first = await read(path)
    const rest = await read(path + '?skip=30&count=100')
    assert.equal(first.length, 30)
    assert.ok(rest.length > 0)
    assert.equal(rest.length, rest.data.length)
    assert.equal(first.total, rest.total)
    assert.equal(first.total, first.length + rest.length)
    assert.equal(new Set([...first.data, ...rest.data].map(({ id }) => id)).size, first.total)
    assert.deepEqual(await read(path + '?skip=999'), { data: [], length: 0, total: first.total })
    assert.equal(request(path + '?skip=-1').status, 400)
    assert.equal(request(path + '?count=NaN').status, 400)
  }
  const all = await read('users?role=Student&count=100')
  const slice = await read('users?role=Student&skip=2&count=3')
  assert.equal(slice.total, all.total)
  assert.deepEqual(slice.data, all.data.slice(2, 5))
  assert.equal((await read('teams/search?hint=墨线')).data[0].name, game.ownTeam.name)
  assert.equal((await read('teams/search?hint=无此战队')).total, 0)
})

test('管理员与原档案一致，角色、账号状态、姓名、邮箱、学号和 ID 均可筛选', async () => {
  const { data } = await read('users?count=100')
  assert.deepEqual(await read('users/' + profile.userId), profile)
  assert.equal(data[0].registerTimeUtc, now - 395 * 86400000)
  for (const role of ['Admin', 'SuperAdmin', 'Teacher', 'Student', 'Banned']) {
    const result = await read('users?role=' + role)
    assert.ok(result.data.length && result.data.every((row) => row.role === role))
  }
  assert.ok(data.some((row) => row.role === 'Student' && !row.emailConfirmed))
  const seed = data.find((row) => row.id === dossierMembers[0].id)
  for (const key of ['id', 'userName', 'stdNumber', 'realName', 'email']) {
    const keyword = encodeURIComponent(' ' + seed[key].toUpperCase() + ' ')
    assert.ok((await read('users?keyword=' + keyword)).data.some((row) => row.id === seed.id))
  }
  assert.equal((await read('users/search?hint=DEMO-ADMIN')).data[0].id, profile.userId)
  assert.equal((await read('users?role=Teacher&keyword=砚青')).total, 0)
  assert.equal(request('users/missing').status, 404)
})

test('战队沿用赛事名称和队员档案，成员可追溯，仅保留公开字段', async () => {
  const { data: teams } = await read('teams?count=100')
  const { data: users } = await read('users?count=100')
  for (const { id, name } of source.rankings) assert.equal(teams.find((team) => team.id === id).name, name)
  assert.ok(teams.some((team) => team.locked) && teams.some((team) => !team.locked))
  const home = teams.find((team) => team.id === game.ownTeam.id)
  assert.deepEqual(home.members.map((user) => user.id), [profile.userId, ...dossierMembers.map((user) => user.id)])
  const clockwork = teams.find((team) => team.name === '钟摆实验室')
  assert.equal(clockwork.members[0].id, clockworkCaptain.id)
  for (const team of teams) {
    assert.equal(team.members.filter((member) => member.captain).length, 1)
    assert.equal(new Set(team.members.map((member) => member.id)).size, team.members.length)
    for (const member of team.members) {
      assert.equal(users.find((user) => user.id === member.id)?.userName, member.userName)
      assert.deepEqual(Object.keys(member).sort(), ['avatar', 'bio', 'captain', 'id', 'userName'])
    }
  }
})

test('学员组默认排除归档，名册、教师、成员计数及反向筛选一致', async () => {
  const groups = await read('student-groups')
  const all = await read('student-groups?includeArchived=true')
  assert.deepEqual(groups, all.filter((group) => !group.isArchived))
  const archived = await read('student-groups?includeArchived=true&keyword=结课')
  assert.ok(archived.length > 0 && archived.every((group) => group.isArchived))
  assert.deepEqual(await read('student-groups?keyword=结课'), [])
  const teachers = (await read('users?role=Teacher')).data
  for (const brief of all) {
    const { members, managers, ...summary } = await read('student-groups/' + brief.id)
    assert.deepEqual(summary, brief)
    assert.equal(members.length, brief.memberCount)
    assert.equal(managers.length, brief.managerCount)
    assert.equal(managers.filter((manager) => manager.roleInGroup === 'Owner').length, 1)
    for (const manager of managers) assert.ok(teachers.some((teacher) => teacher.id === manager.teacherId))
    if (brief.isArchived) continue
    const filter = await read('users?role=Student&groupId=' + brief.id)
    assert.deepEqual(filter.data.map((row) => row.id), members.map((member) => member.studentId))
  }
  assert.equal(request('student-groups/99999').status, 404)
})

test('系统设置匹配本地站点与阅读权限，处理器不接管无关地址或写操作子路径', async () => {
  const { globalConfig, accountPolicy, containerPolicy, trainingContainerPolicy } = await read('config')
  assert.equal(globalConfig.title, 'YINYU 本地演示')
  assert.equal(globalConfig.slogan, '本地演示数据')
  assert.equal(accountPolicy.allowRegister, false)
  assert.equal(accountPolicy.emailConfirmationRequired, false)
  assert.equal(containerPolicy.defaultLifetime, 120)
  assert.equal(containerPolicy.extensionDuration, 120)
  assert.equal(containerPolicy.renewalWindow, 10)
  assert.equal(trainingContainerPolicy.maxContainerCountPerUser, 1)
  for (const path of ['users/123/password', 'config/logo', 'student-groups/701/members', 'student-groups/701/managers', 'games'])
    assert.equal(request(path), null)
})
