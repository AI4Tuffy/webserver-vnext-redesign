// 仅供本地演示的后台只读快照。入口在确认登录且请求为 GET 后调用。
import { questions } from './demo-seed-content.mjs'
import { dossierMembers, exhibition } from './demo-seed-dossier.mjs'

const minute = 60_000
const hour = 60 * minute
const day = 24 * hour
const fail = (status, title) => Response.json({ title }, { status })

function gameInfo({ id, title, summary, content, gameType, start, end, hidden = false, limit = 4 }) {
  return {
    id, title, summary, content: content ?? '## 赛事说明\n\n' + summary, gameType, start, end, hidden,
    acceptWithoutReview: false, teamMemberCountLimit: limit, containerCountLimit: gameType === 'Theory' ? 0 : 3,
    practiceMode: false, isTest: false, writeupRequired: false, writeupDeadline: end,
    writeupNote: '', poster: null, bloodBonus: 0,
  }
}

function gamePage(games, params, now) {
  const skip = Number(params.get('skip') ?? 0)
  const count = Number(params.get('count') ?? 30)
  if (!Number.isSafeInteger(skip) || skip < 0 || !Number.isSafeInteger(count) || count < 1 || count > 100)
    return fail(400, '赛事分页参数无效。')
  const keyword = (params.get('q') ?? params.get('keyword') ?? '').trim().toLowerCase()
  const type = params.get('type')
  const status = params.get('status')
  const matches = games.filter((game) => {
    const state = game.start > now ? 'scheduled' : game.end <= now ? 'ended' : 'running'
    return (!type || type === game.gameType) && (!status || status === state) &&
      [game.id, game.title, game.summary].some((value) => String(value).toLowerCase().includes(keyword))
  })
  const data = matches.slice(skip, skip + count)
  return Response.json({ data, total: matches.length, length: data.length })
}

function phases({ id, start, end, gameType }) {
  const ctf = gameType === 'Jeopardy'
  const names = ctf ? ['自由解题', '集中复核'] : ['独立作答', '检查与交卷']
  const split = end - Math.min(30 * minute, Math.floor((end - start) / 6))
  return names.map((name, index) => ({
    id: id * 10 + index + 1, gameId: id, name, startTime: index ? split : start, endTime: index ? end : split,
    ctfEnabled: ctf,
  }))
}

function notices({ id, start, end, gameType }, now) {
  const theory = gameType === 'Theory'
  const rows = [
    [start - day, theory ? '试卷包含单选、多选与判断题。请在开考前确认参赛名单。' : '请队长核对报名赛区及成员名单，确认分工。'],
    [start, theory ? '试卷已开放，请独立作答。交卷前可用题目索引检查遗漏。' : '赛题已开放，建议在解题记录中留存每一步判断的依据。'],
    [end, theory ? '本场考试已结束，成绩按队伍最高个人得分统计。' : '本场比赛已结束，请各队整理题解并交流复盘。'],
  ]
  return rows
    .map(([time, text], index) => ({ id: id * 10 + index + 1, time, type: 'Normal', values: [text] }))
    .filter((notice) => notice.time <= now)
    .reverse()
}

function team(id, name, people) {
  const members = people.map((person, index) => ({
    userId: person.id ?? 'ad000000-0000-4000-8000-' + String(id * 10 + index).padStart(12, '0'),
    userName: person.userName ?? person,
  }))
  return { id, name, members, captainId: members[0].userId, locked: true }
}

function registrations(gameId, entries) {
  return entries.map(([team, divisionId, status = 'Accepted'], index) => ({
    id: gameId * 100 + index + 1, team, divisionId, status,
    registeredMembers: team.members.map((member) => member.userId),
  }))
}

function theoryExam({ id, start, end }, applicants, now) {
  const items = questions.slice(0, 3).map((question, index) => ({
    ...question, bankName: '会话与身份', id: id * 10 + index + 1, sourceQuestionId: question.id,
    order: index + 1, score: index === 1 ? 40 : 30,
  }))
  const maxScore = items.reduce((sum, item) => sum + item.score, 0)
  const paper = {
    id, gameId: id, title: '会话与身份 · ' + (id === 2 ? '公开课随堂测验' : '结课考核'),
    description: '结合课堂记录，辨认会话属性的作用与身份判断的依据。多选题须选出全部正确选项。',
    questions: items, totalScore: maxScore, isPublished: true, publishedAt: start - hour, updatedAt: start - hour,
  }
  const scores = [maxScore, 70, 60, 30]
  const submissions = []
  const scoreboard = []
  for (const { team, divisionId, status, id: participationId } of applicants) {
    if (status !== 'Accepted') continue
    const rank = scoreboard.length + 1
    for (const [index, member] of team.members.entries()) {
      const draft = now < end && index > 0
      const updatedAt = draft ? now - index * minute : start + (10 + submissions.length * 2) * minute
      const score = draft ? 0 : scores[Math.min(rank - 1 + index, scores.length - 1)]
      const result = {
        teamId: team.id, teamName: team.name, userName: member.userName,
        submittedAt: draft ? null : updatedAt, score, maxScore,
      }
      submissions.push({
        ...result, id: id * 100 + submissions.length + 1, participationId, userId: member.userId,
        status: draft ? 'Draft' : 'Submitted', updatedAt,
      })
      if (index === 0) scoreboard.push({ ...result, rank, divisionId })
    }
  }
  return { paper, results: { submissions, scoreboard } }
}

function eventChallenges(fixture) {
  const source = fixture.source?.challenges ?? []
  return Object.values(fixture.scoreboard.challenges).flat().map(({ id, title, category, score, solved }) => {
    const row = source.find((item) => item.id === id)
    const bytes = fixture.attachments?.get(id)
    const attachment = bytes ? {
      id, type: 'Local', fileSize: bytes.byteLength,
      url: '/api/game/' + fixture.info.id + '/challenges/' + id + '/attachments/' + encodeURIComponent(row.attachment),
    } : null
    return {
      id, title, category, score, solved,
      content: row?.content?.split('\n\n答案格式为')[0] ?? '请根据归档材料复核「' + title + '」的判读过程。',
      hints: row?.hints ?? [], attachment, fileName: row?.attachment ?? null,
    }
  })
}

function challengeResponse(rows, challengeId) {
  const list = rows.map(({ id, title, category, score, isEnabled = true }) => ({
    id, title, category, type: 'StaticAttachment', environment: 'None', isEnabled,
    score, originalScore: score, minScore: Math.round(score * 0.25), deadlineUtc: null,
  }))
  if (!challengeId) return Response.json(list)
  const index = rows.findIndex((row) => row.id === Number(challengeId))
  if (index < 0) return fail(404, '赛题不存在。')
  const { content, hints = [], solved = 0, attachment = null, fileName = null } = rows[index]
  return Response.json({
    ...list[index], content, hints, acceptedCount: solved, attachment, fileName, flags: [],
    containerImage: '', testContainer: null, submissionLimit: 0, minScoreRate: 0.25, difficulty: 5,
  })
}

export function createDemoEvents({ now, game, profile, practice }) {
  const roster = [{ id: profile.userId, userName: profile.userName }, ...dossierMembers]
  const main = team(875010, '墨线工作台', roster)
  const rival = team(875012, '回声读图小组', ['朝露', '夕照'])
  const archive = exhibition(main, rival, 879510, now)
  const otherNames = [['星河', '晓曲'], ['千帆', '兰舟', '流萤'], ['南风', '青禾']]
  const teams = game.scoreboard.items.map(({ id, name }, index) =>
    team(id, name, id === game.ownTeam?.id ? roster : otherNames[index % otherNames.length])
  )
  const study = team(875013, '折页研习社', ['临川', '疏雨'])
  const visiting = team(875014, '春潮观察站', ['云帆', '初阳', '水杉'])
  const start = Math.floor(now / hour) * hour
  // 额外的三场仅供后台查看，保持隐藏，不在选手目录中增加无法报名的入口。
  const games = [
    game.info,
    {
      id: 2, title: '会话与身份 · 理论公开课', gameType: 'Theory', start: start - hour, end: start + 2 * hour,
      hidden: true, summary: '从课堂的响应记录出发，辨析请求、会话与身份之间的关系。',
    },
    {
      id: 3, title: '数字标本室 · 组队邀请赛', gameType: 'Jeopardy', start: start + 12 * hour, end: start + 18 * hour,
      hidden: true, summary: '从练习题库选取四份数字标本，按组完成观测、记录和复核。',
    },
    {
      id: 4, title: '会话与身份 · 理论结课考核', gameType: 'Theory', start: start - 3 * day, end: start - 3 * day + 2 * hour,
      hidden: true, summary: '结课考核已归档，保留个人答卷与队伍成绩。',
    },
    archive.info,
  ].map(gameInfo)
  const theoryTeams = [[main, 1], [rival, 2], [study, 3]]
  const entries = new Map([
    [game.info.id, [
      ...teams.map((team) => [team, null]), [study, null, 'Rejected'],
      [visiting, 2, now < game.info.end ? 'Pending' : 'Suspended'],
    ]],
    [2, [...theoryTeams, [visiting, 2, 'Suspended']]],
    [3, [[main, 1], [rival, 2, 'Pending'], [study, 3, 'Pending'], [visiting, null, 'Rejected']]],
    [4, theoryTeams],
    [archive.info.id, [[main, 1], [rival, 2]]],
  ])
  const challenges = new Map([
    [game.info.id, eventChallenges(game)],
    [archive.info.id, eventChallenges(archive)],
    [3, practice.slice(0, 4).map(({ id, title, category }, index) => ({
      id: 300 + id, title, category, score: 100 + 50 * index, isEnabled: index < 2,
      content: '## ' + title + '\n\n根据练习课上的原始记录，整理可供同组复核的观测结果。',
    }))],
  ])
  const divisions = archive.info.divisions.map(({ id, name, defaultPermissions }) => ({
    id, name, defaultPermissions, challengeConfigs: [],
  }))

  return (url) => {
    const path = url.pathname.replace(/\/$/, '')
    if (path === '/api/edit/games') return gamePage(games, url.searchParams, now)
    const match = /^\/api\/edit\/games\/(\d+)(?:\/(divisions|notices|challenges)(?:\/(\d+))?)?$/.exec(path)
      ?? /^\/api\/game\/(\d+)\/(participations)$/.exec(path)
      ?? /^\/api\/admin\/theory\/games\/(\d+)\/(paper|results)$/.exec(path)
    const phase = /^\/api\/v1\/phases\/(\d+)$/.exec(path)
    if ((!match && !phase) || (match?.[3] && match[2] !== 'challenges')) return null
    const id = Number(match?.[1] ?? phase[1])
    const info = games.find((row) => row.id === id)
    if (!info) return fail(404, '比赛不存在。')
    if (phase) return Response.json(phases(info))
    const [, , section, challengeId] = match
    if (!section) return Response.json(info)
    if (section === 'notices') return Response.json(notices(info, now))
    if (section === 'divisions') return Response.json(divisions)
    if (section === 'challenges') return challengeResponse(challenges.get(id) ?? [], challengeId)
    const applicants = registrations(id, entries.get(id))
    if (section === 'participations') return Response.json(applicants)
    if (info.gameType !== 'Theory') return fail(404, '本场比赛没有理论试卷。')
    return Response.json(theoryExam(info, applicants, now)[section])
  }
}
