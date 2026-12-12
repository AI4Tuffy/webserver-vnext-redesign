// 结业展只保存名册、课堂计分和回收结果。所有读取来自同一份结束时的快照。
const minute = 60_000
const hour = 60 * minute
const day = 24 * hour

function targetPage(targets, params) {
  const after = params.get('after')
  const limit = Number(params.get('limit') ?? 30)
  const offset = after ? targets.findIndex((item) => item.id === after) + 1 : 0
  if ((after && !offset) || !Number.isSafeInteger(limit) || limit < 1 || limit > 100)
    return Response.json({ title: '队伍环境分页参数无效。' }, { status: 400 })
  const items = targets.slice(offset, offset + limit)
  return Response.json({ items, nextCursor: offset + items.length < targets.length ? items.at(-1).id : null })
}

export function createDemoArchive({ now, teams, tasks }) {
  // 上海时间前两天上午九点开场，先答卷，再读图，最后分组展示一小时。
  const start = Math.floor((now + 8 * hour) / day) * day - 2 * day + hour
  const reading = start + 30 * minute
  const showcase = reading + 2 * hour
  const end = showcase + hour
  const info = {
    id: 5, title: '纸上观测 · 综合研习结业展', gameType: 'Mixed', hidden: true, start, end,
    summary: '三支队伍重读秋季协作赛的四份材料，完成理论测验与分组展示。展览已结束，场地已回收。',
    content: [
      '## 结业展记录',
      '个人完成「会话与身份」测验后，各组共同校对往返报文、色卡、字母方阵与档案时间戳。',
      '三轮展示依次交流原始记录、判读依据与复核结论。每轮讲解与点评各十分钟。展示榜只统计课堂出勤，理论成绩单独列出。',
      '这是课堂归档样例。展示结束后已回收全部队伍环境，仅保留计分与分组记录。',
    ].join('\n\n'),
  }
  const phases = [
    ['独立答卷', start, reading, false],
    ['资料判读', reading, showcase, true],
    ['分组展示', showcase, end, false],
  ].map(([name, startTime, endTime, ctfEnabled], index) => ({
    id: 51 + index, gameId: info.id, name, startTime, endTime, ctfEnabled,
  }))
  const notices = [
    [start, '请独立完成理论测验，交卷后按赛区分组。'],
    [reading, '四份资料已开放，请在展签上标明判读依据。'],
    [showcase, '分组展示开始，依次交流原始记录、判读依据与复核结论。'],
    [end + 15 * minute, '结业展已结束。三组展品及成绩已归档，队伍环境均已回收。'],
  ].map(([time, text], index) => ({ id: 51 + index, time, type: 'Normal', values: [text] })).reverse()

  const exhibits = [
    { id: 'captions', name: '读图展签', title: '核对展签与原始材料', score: 40 },
    { id: 'notes', name: '复盘手册', title: '整理小组复核记录', score: 60 },
  ]
  const rounds = 3
  const points = 10
  const period = { attackPhaseMinutes: 10, patchPhaseMinutes: 10 }
  // 按队伍实际完成的题数汇总 CTF 分值与题目通过数。课堂展示仅计出勤分。
  const records = teams.map((team, index) => ({
    team, completed: tasks.slice(0, tasks.length - index), attendance: rounds * exhibits.length - index,
  }))
  const captions = [
    '把两份往返记录按时间排好，在展签上标明支持这个顺序的页码。',
    '为色卡补一张阅读方向示意图，记录同组成员如何核对颜色的位置。',
    '参照方阵边缘的行列标记，给每张字母卡片写一条可复查的位置说明。',
    '核对展品的采集时间与入册时间，并在时间轴上标出二者的先后。',
  ]
  const challenges = tasks.map((task, index) => ({
    id: 510 + index, title: task.title, category: task.category, score: task.score,
    solved: records.filter((row) => row.completed.includes(task)).length,
    content: '## 展签记录\n\n' + captions[index],
  }))
  const scoreboard = records.map(({ team, completed, attendance }, index) => {
    const ctfScore = completed.reduce((sum, task) => sum + task.score, 0)
    const slaScore = attendance * points
    return {
      rank: index + 1, teamId: team.id, teamName: team.name, ctfScore, totalScore: ctfScore + slaScore,
      awdpScore: slaScore, slaScore, attackScore: 0, patchScore: 0, penaltyScore: 0,
    }
  })
  const services = exhibits.map(({ name }, index) => ({
    id: 501 + index, name: name + '（已归档）', totalRounds: rounds, slaPoints: points, ...period,
  }))
  const instances = services.map(({ id: serviceId, name: serviceName }) => ({
    serviceId, serviceName,
    teamStatuses: teams.map((team, index) => ({
      instanceId: serviceId * 10 + index + 1, serviceId, serviceName, teamId: team.id, teamName: team.name,
      isRunning: false, canManage: false, lastCheckerStatus: 'Skipped',
      remainingResetCount: 0, remainingRecoveryCount: 0,
    })),
  }))
  const status = { gameId: info.id, status: 'Finished', currentRound: rounds, roundStartTime: end - hour / rounds, ...period }
  const emptyLog = { data: [], total: 0, length: 0 }

  const topologyId = 'classroom-archive-5'
  const assets = exhibits.map(({ id, name }) => ({ id, name, kind: 'container' }))
  const releases = [{
    topologyId, topologyName: '结业展图册（已归档）', releaseId: topologyId + '-v1',
    version: 1, networkCount: 0, assetCount: assets.length, publishedAt: start - day,
  }]
  const binding = {
    gameId: info.id, topologyId, activeReleaseId: null, maxResetCount: 0, objectiveRevision: 1,
    objectives: exhibits.map(({ id, title, score }, index) => ({
      id: 51 + index, key: 'review-' + id, assetKey: id, title, score, category: '课堂复核',
      description: '结业展小组互评记录，仅供归档查阅。', dynamic: false, maxAttempts: 0,
      visible: false, checkpoint: false, prerequisiteKeys: [], orderIndex: index,
    })),
  }
  const targets = teams.map((team, index) => ({
    id: 'archive-5-' + team.id, externalSubject: 'team:' + team.id, displayName: team.name,
    runtimeId: null, status: 'destroyed', updatedAt: end + (index + 1) * 5 * minute, error: null,
  }))
  const rollout = {
    id: 'archive-5', status: 'completed', preparationRequested: false, desiredAccessOpen: false,
    counts: {
      total: targets.length, destroyed: targets.length, pending: 0, provisioning: 0, ready: 0,
      accessOpen: 0, failed: 0, draining: 0, paused: 0,
    },
  }

  const awdp = '/api/admin/awdp/games/' + info.id
  const lab = '/api/admin/pentest/games/' + info.id + '/teamlab'
  const snapshots = new Map([
    [awdp + '/services', services], [awdp + '/status', status],
    [awdp + '/instances', instances], [awdp + '/scoreboard', scoreboard],
    [awdp + '/attacklogs', emptyLog], [awdp + '/patches', emptyLog],
    [lab, { binding, rollout }], [lab + '/releases', releases], [lab + '/assets', assets],
  ])
  return {
    info, phases, notices, challenges,
    read(path, params) {
      if (path === lab + '/targets') return targetPage(targets, params)
      return snapshots.has(path) ? Response.json(snapshots.get(path)) : null
    },
  }
}
