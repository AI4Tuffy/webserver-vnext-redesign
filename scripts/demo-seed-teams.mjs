import { randomUUID } from 'node:crypto'

const demoMember = (userName, bio, captain = false) => ({ id: randomUUID(), userName, bio, captain })
const userMember = (profile, captain = false) => ({
  id: profile.userId,
  userName: profile.userName,
  avatar: profile.avatar,
  bio: profile.bio,
  captain,
})

export function createTeamSeeds() {
  let initialized = false
  let nextRequest = 1
  const teams = new Map()
  const reserved = new Set()
  const rosterOf = (team, id) => team.members.find((member) => member.id === id)
  const publicInfo = ({ id, name, bio, locked, members }) => ({ id, name, bio, locked, members })
  function requestFor(team, user, message, createdAtUtc) {
    return { id: nextRequest++, teamId: team.id, teamName: team.name, user, message, status: 'Pending', createdAtUtc }
  }

  function initialize(profile, upstream) {
    if (initialized) return
    initialized = true
    if (upstream.length >= 2 && upstream.some((team) => team.members?.length >= 3)) return
    const used = new Set(upstream.map((team) => team.id))
    let id = 875010
    function add(name, bio, members) {
      while (used.has(id)) id++
      const team = { id: id++, name, bio, locked: false, members, requests: [], invite: randomUUID() }
      teams.set(team.id, team)
      reserved.add(team.id)
      return team
    }
    const main = add('经纬测绘社', '一起研读协议、辨认文件结构，也为每次练习留下可复核的记录。', [
      userMember(profile, true),
      demoMember('砚青', '整理实验记录与勘误'),
      demoMember('南星', '负责数据可视化'),
      demoMember('木棉', '校对档案与样本'),
    ])
    const now = Date.now()
    main.requests.push(
      requestFor(
        main,
        demoMember('阿澄', '关注协议与通信'),
        '我整理了一份课程观察笔记，希望参加周末的读图练习。',
        now - 3600000
      ),
      requestFor(
        main,
        demoMember('岸芷', '研究档案编目'),
        '想一起做文件取证与材料归档，可以负责撰写复盘。',
        now - 86400000
      )
    )
    if (!upstream.length)
      add('钟摆实验室', '每周交流采样、计时与测量误差。', [
        demoMember('陆游标', '整理测量笔记', true),
        userMember(profile),
      ])
    add('回声读图小组', '公开招募对数字记录与可视化有兴趣的同学。', [
      demoMember('朝露', '维护公共题单', true),
      demoMember('夕照', '收集读图练习'),
    ])
  }

  return async ({ url, method, profile, read, json, body }) => {
    const path = url.pathname.replace(/\/$/, '')
    if (!/^\/api\/team(?:\/|$)/.test(path) || !profile?.userId) return null
    const actor = profile.userId
    const fail = (text, status = 400) => json({ title: text }, status)
    const match = /^\/api\/team\/(\d+)(?:\/(.*))?$/.exec(path)
    const isList = path === '/api/team' && method === 'GET'
    const isDemoViewer = ['Admin', 'SuperAdmin'].includes(profile.role) || profile.userName?.toLowerCase() === 'admin'
    // A bookmarked seed detail or search can arrive before the workspace asks for its list.
    if (isList || (!initialized && isDemoViewer && (Number(match?.[1]) >= 875010 || path === '/api/team/search'))) {
      const upstream = await read('/api/team')
      if (!upstream.ok) return upstream
      const rows = await upstream.json()
      if (!Array.isArray(rows)) return fail('战队列表格式异常。', 502)
      if (isDemoViewer) initialize(profile, rows)
      if (isList)
        return json([
          ...Array.from(teams.values())
            .filter((team) => rosterOf(team, actor))
            .map(publicInfo),
          ...rows,
        ])
    }
    if (path === '/api/team/search' && method === 'GET') {
      const upstream = await read(url.pathname + url.search)
      if (!upstream.ok && upstream.status !== 404) return upstream
      const rows = upstream.ok ? await upstream.json() : []
      const query = url.searchParams.get('hint')?.trim().toLowerCase()
      const matches = query
        ? [...teams.values()].filter((team) => team.name.toLowerCase().includes(query) || String(team.id) === query)
        : []
      return json([...matches.map(publicInfo), ...rows])
    }
    if (path === '/api/team/accept' && method === 'POST' && teams.size) {
      const code = await body()
      const team = [...teams.values()].find((team) => team.invite === code)
      if (!team) return null
      if (rosterOf(team, actor)) return fail('你已在本队。')
      team.members.push(userMember(profile))
      const pending = team.requests.find((item) => item.user.id === actor && item.status === 'Pending')
      if (pending) Object.assign(pending, { status: 'Accepted', reviewedAtUtc: Date.now() })
      return json({})
    }
    if (!match || !reserved.has(Number(match[1]))) return null
    const team = teams.get(Number(match[1]))
    if (!team) return fail('战队不存在。', 404)
    const action = match[2] ?? ''
    const member = rosterOf(team, actor)
    if (!action && method === 'GET') return json(publicInfo(team))
    if (action === 'requests' && method === 'POST') {
      if (member || team.requests.some((r) => r.user.id === actor && r.status === 'Pending'))
        return fail('已加入或有待审核的申请。')
      const { message = '' } = await body()
      if (typeof message !== 'string' || message.length > 128) return fail('申请说明最多 128 字。')
      team.requests.push(requestFor(team, userMember(profile), message, Date.now()))
      return json({})
    }
    if (action === 'leave' && method === 'POST') {
      if (!member || member.captain) return fail('队长请先转让队长或解散战队。')
      team.members = team.members.filter((m) => m.id !== actor)
      return json({})
    }
    if (!member?.captain) return fail('仅队长可以进行此操作。', 403)
    if (action === 'requests' && method === 'GET') return json(team.requests)
    if (action === 'invite' && (method === 'GET' || method === 'PUT')) {
      if (method === 'PUT') team.invite = randomUUID()
      return json(team.invite)
    }
    if (action.startsWith('requests/') && method === 'POST') {
      const item = team.requests.find((r) => r.id === Number(action.slice(9)) && r.status === 'Pending')
      if (!item) return fail('没有待审核的申请。')
      const { accepted } = await body()
      if (typeof accepted !== 'boolean') return fail('请选择审核结果。')
      item.status = accepted ? 'Accepted' : 'Rejected'
      item.reviewedAtUtc = Date.now()
      if (accepted && !rosterOf(team, item.user.id)) team.members.push({ ...item.user })
      return json({})
    }
    if (action.startsWith('kick/') && method === 'POST') {
      const target = rosterOf(team, action.slice(5))
      if (!target || target.captain) return fail('请选择一名普通成员。')
      team.members = team.members.filter((m) => m !== target)
      return json(publicInfo(team))
    }
    if (action === 'transfer' && method === 'PUT') {
      const { newCaptainId } = await body()
      const target = rosterOf(team, newCaptainId)
      if (!target || target.captain) return fail('请选择一名普通成员。')
      member.captain = false
      target.captain = true
      return json(publicInfo(team))
    }
    if (!action && method === 'PUT') {
      const { name, bio } = await body()
      if (!name?.trim() || name.length > 20 || typeof bio !== 'string' || bio.length > 72)
        return fail('请检查战队名称和简介长度。')
      Object.assign(team, { name: name.trim(), bio: bio.trim() })
      return json(publicInfo(team))
    }
    if (!action && method === 'DELETE') {
      teams.delete(team.id)
      return json({})
    }
    return fail('该操作在演示战队上不可用。', 405)
  }
}
