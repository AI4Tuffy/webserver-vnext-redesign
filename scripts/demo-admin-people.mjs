// 本地演示的只读治理目录。用户、战队与学员组引用同一批身份，所有地址均为保留示例地址。
import { tracks } from './demo-seed-content.mjs'
import { clockworkCaptain, dossierMembers, memberOverview, visitingStudents } from './demo-seed-dossier.mjs'

const day = 86400000
const memberNames = [
  '知秋', '观澜', '时雨', '北辰', '青禾', '远帆',
  '言舟', '竹笺', '墨池', '闻溪', '林深', '砚白', '稚夏', '新桐', '望舒', '汀兰',
  '方圆', '向晚', '星野', '晓川', '静远', '予安', '书禾', '秋实', '一帆', '疏影',
  '清晏', '南乔', '长风', '希声', '陆离', '云岫', '景明', '桑榆', '西窗', '逸青',
  '雪松', '月白', '乔木', '海棠', '白露', '晴岚', '南风', '一苇', '木樨', '松涛',
]
const workshopNames = [
  '折页研习社', '春潮观察站', '半格胶卷', '午夜校对组', '小数点', '索引卡片', '复写纸',
  '蓝晒工房', '山谷信号站', '向北观测队', '录音带', '平行线', '晨间读图社', '铅字盒',
  '采样小站', '风向标', '光圈与快门', '田野笔记', '刻度之间', '解码手册', '叠印小组',
  '长波收音机', '行间批注', '留声机', '石墨实验桌', '观测日志', '横纵坐标', '资料室来信',
]

function profileFields({ userName, realName, role, email, stdNumber, bio, phone, avatar }) {
  return { userName, realName, role, email, stdNumber, bio, phone, avatar }
}

function makeDirectory(now, profile, practice) {
  const users = []
  function add(person, role, confirmed = true) {
    const ordinal = users.length + 1
    const user = {
      id: person.id ?? 'fe450000-d9a8-48af-8c33-' + String(ordinal).padStart(12, '0'),
      userName: person.userName,
      realName: person.realName ?? null,
      role,
      stdNumber: role === 'Student' ? 'YN26' + String(ordinal).padStart(4, '0') : null,
      email: 'yn' + String(ordinal).padStart(2, '0') + '@study.invalid',
      phone: null,
      avatar: null,
      bio: person.bio,
      emailConfirmed: confirmed,
      registerTimeUtc: now - (person.id || role === 'Teacher' ? 395 : 305 - ordinal * 3) * day,
      lastVisitedUtc: confirmed ? now - ordinal * ordinal * 60000 : null,
      ip: confirmed ? '192.0.2.' + ordinal : '',
      studentGroups: [],
    }
    users.push(user)
    return user
  }

  // 不序列化外部对象中的会话信息、附件、答案或用户凭据。
  const admin = add({ id: profile.userId, userName: profile.userName }, profile.role)
  Object.assign(admin, profileFields(profile))
  const students = [...dossierMembers, clockworkCaptain].map((person, i) =>
    add({ ...person, realName: ['叶砚青', '周南星', '许木棉', '陆游标'][i] }, 'Student')
  )
  const teachers = tracks.map(({ teacher, title }) =>
    add({ userName: teacher, realName: teacher, bio: '负责课程《' + title + '》。' }, 'Teacher')
  )
  add({ userName: '研习站务', realName: '演示站务', bio: '管理本地演示站点。' }, 'SuperAdmin')
  add({ userName: '待确认学员', realName: '徐新', bio: '等候学员资料确认。' }, 'Student', false)
  add({ userName: '往期访客', realName: '贺林', bio: '往期临时访客，当前已停用。' }, 'Banned')

  const topics = practice.filter((row) => row.isEnabled !== false && row.title).map((row) => row.title)
  const surnames = '张陈林赵苏吴李周杨顾徐王何秦许江路沈陆陶'
  const learners = [...visitingStudents, ...memberNames.map((userName) => ({ userName }))]
  learners.forEach((person, index) => {
    const { userName } = person
    const realName = surnames[index % surnames.length] + userName
    const bio = topics.length ? '最近在整理《' + topics[index % topics.length] + '》的练习笔记。' : '参与每周研习。'
    students.push(add({ realName, bio, ...person }, 'Student'))
  })
  return { users, admin, teachers, students }
}

function makeGroups(now, teachers, students) {
  function group(id, name, description, people, staff, archived = false) {
    const updatedAt = now - (archived ? 48 : id % 10) * day
    const members = people.map((user, index) => {
      if (!archived) user.studentGroups.push({ id, name })
      return {
        studentId: user.id,
        userName: user.userName,
        realName: user.realName,
        stdNumber: user.stdNumber,
        avatar: user.avatar,
        joinedAt: updatedAt - (7 + index) * day,
        note: index === 0 ? '本期学习记录整理人' : '',
      }
    })
    const managers = staff.map(({ id: teacherId, userName, realName }, index) => ({
      teacherId, userName, realName, roleInGroup: index === 0 ? 'Owner' : 'Assistant',
    }))
    return {
      id, name, description, isArchived: archived, updatedAt,
      memberCount: members.length, managerCount: managers.length, members, managers,
    }
  }

  const groups = tracks.map(({ tags, title }, index) => group(
    701 + index, tags[0] + '研习组', '配套课程《' + title + '》，每周交换观察笔记。',
    students.filter((_, i) => i % tracks.length === index),
    index % 2 ? [teachers[index]] : [teachers[index], teachers[index + 1]],
  ))
  groups.push(
    group(705, '协作赛复盘组', '跨课程复核比赛时间线和原始记录。', students.slice(0, 7), [teachers[1], teachers[3]]),
    group(706, '往期读图班', '已结课，保留学员名册供回查。', students.slice(3, 12), [teachers[2]], true),
  )
  return groups
}

function makeTeams(game, admin, students) {
  const teams = []
  function add(id, name, bio, roster, locked = false) {
    const members = roster.map(({ id, userName, bio, avatar }, index) => ({ id, userName, bio, avatar, captain: index === 0 }))
    teams.push({ id, name, bio, avatar: null, locked, members })
  }
  const rosterAt = (offset, size) =>
    Array.from({ length: size }, (_, n) => students[(offset + n) % students.length])
  const main = game.ownTeam
  if (main) add(main.id, main.name, '留一笔可复核的证据，把每个人的发现接成同一条线。', [admin, ...students.slice(0, 3)])
  const others = game.scoreboard.items.filter(({ id }) => id !== main?.id)
  others.forEach(({ id, name }, i) => {
    const roster = rosterAt(6 + 4 * i, 2 + i % 3)
    add(id, name, '参加《' + game.info.title + '》，保留赛后研讨记录。', roster, i === 1)
  })
  add(875011, '钟摆实验室', '每周交流采样、计时与测量误差。', [students[3], admin])
  add(875012, '回声读图小组', '公开招募对数字记录与可视化有兴趣的同学。', students.slice(4, 6))
  workshopNames.forEach((name, index) => {
    const track = tracks[index % tracks.length]
    const roster = rosterAt(16 + index * 2, index < 2 ? index + 2 : 1 + index % 4)
    add(875013 + index, name, track.tags.join('、') + '方向的课后研讨。', roster, index % 6 === 3)
  })
  return teams
}

const config = {
  globalConfig: {
    title: 'YINYU 本地演示', slogan: '本地演示数据', description: '本地预览站，管理数据只读。',
    footerInfo: '本地演示 · 管理数据只读', customTheme: null, apiEncryption: false, logoHash: null, faviconHash: null,
  },
  accountPolicy: {
    allowRegister: false, activeOnRegister: false, useCaptcha: false, emailConfirmationRequired: false, emailDomainList: '',
  },
  containerPolicy: {
    autoDestroyOnLimitReached: false, maxExerciseContainerCountPerUser: 2, defaultLifetime: 120, extensionDuration: 120, renewalWindow: 10,
  },
  trainingContainerPolicy: { maxContainerCountPerUser: 1 },
}

export const demoBrand = config.globalConfig

function page(rows, query) {
  const skip = Number(query.get('skip') ?? 0)
  const count = Number(query.get('count') ?? 30)
  if (!Number.isSafeInteger(skip) || skip < 0 || !Number.isSafeInteger(count) || count < 1)
    return Response.json({ title: '分页参数无效。' }, { status: 400 })
  const data = rows.slice(skip, skip + Math.min(count, 100))
  return Response.json({ data, length: data.length, total: rows.length })
}

function matches(term, ...fields) {
  return !term || fields.some((value) => value?.toLowerCase().includes(term))
}

export function createDemoDirectory({ now, game, profile, practice }) {
  const { users, admin, teachers, students } = makeDirectory(now, profile, practice)
  const groups = makeGroups(now, teachers, students)
  const teams = makeTeams(game, admin, students)
  return { users, groups, teams }
}

// 由演示网关先验证登录状态与请求方法。两处 /search 为生成客户端定义的只读 POST。
export function createDemoPeople({ users, groups, teams }) {
  return ({ pathname, searchParams: query }) => {
    if (pathname === '/api/admin/config') return Response.json(config)
    const term = (query.get('hint') ?? query.get('keyword') ?? '').trim().toLowerCase()
    if (pathname === '/api/admin/users' || pathname === '/api/admin/users/search') {
      const role = query.get('role')
      const groupId = query.get('groupId')
      const rows = users.filter((user) =>
        (!role || user.role === role) &&
        (!groupId || user.studentGroups.some((group) => group.id === Number(groupId))) &&
        matches(term, user.userName, user.realName, user.email, user.stdNumber, user.id)
      )
      return page(rows, query)
    }
    if (pathname === '/api/admin/teams' || pathname === '/api/admin/teams/search') {
      return page(teams.filter((team) => matches(term, team.name)), query)
    }
    if (pathname === '/api/admin/student-groups') {
      const archived = query.get('includeArchived') === 'true'
      const rows = groups.filter((group) => (archived || !group.isArchived) && matches(term, group.name, group.description))
      return Response.json(rows.map(({ members, managers, ...brief }) => brief))
    }
    const groupPath = /^\/api\/admin\/student-groups\/(\d+)$/.exec(pathname)
    if (groupPath) {
      const group = groups.find((row) => row.id === Number(groupPath[1]))
      return group ? Response.json(group) : Response.json({ title: '未找到学员组。' }, { status: 404 })
    }
    const userPath = /^\/api\/admin\/users\/([^/]+)$/.exec(pathname)
    if (userPath) {
      const user = users.find((row) => row.id === userPath[1])
      return user ? Response.json({ userId: user.id, ...profileFields(user) }) : Response.json({ title: '未找到用户。' }, { status: 404 })
    }
    return null
  }
}

// 课程署名和组队申请链接到公开档案。显式挑选公开字段，管理目录里的联系方式与学号不出现在这里。
export function createDemoProfiles({ now, directory, courses }) {
  const linked = directory.users.filter((user) => user.role === 'Teacher' || visitingStudents.some((member) => member.id === user.id))
  const profiles = new Map(linked.map((user, i) => {
    const facts = memberOverview(Array.from({ length: 8 }, (_, j) =>
      i % 8 === j ? 21 + i : 1 + (13 * i + j * 3) % 12
    ), i, now)
    facts.metrics.gameCount = 0
    return [user.id, { user, facts }]
  }))
  return ({ pathname, searchParams }) => {
    const match = /^\/api\/users\/([^/]+)(?:\/(activity|overview|history))?$/.exec(pathname)
    const record = match && profiles.get(match[1])
    if (!record) return null
    const { user, facts } = record
    if (match[2] === 'activity') {
      const from = searchParams.get('from') || ''
      const to = searchParams.get('to') || '9999'
      return Response.json(facts.trend.filter(({ date }) => date >= from && date <= to)
        .map(({ date, delta }) => ({ date, total: delta, ctf: delta, training: 0, theory: 0, awdp: 0, penetration: 0 })))
    }
    if (match[2] === 'overview') {
      if ((searchParams.get('window') ?? '365d') !== '365d') return Response.json({ title: '此演示档案仅提供年度统计。' }, { status: 400 })
      return Response.json(facts)
    }
    const taught = user.role === 'Teacher'
      ? courses().filter((course) => course.teachers.some((teacher) => teacher.userName === user.userName))
      : []
    if (match[2] === 'history') {
      const type = searchParams.get('type') ?? 'all'
      const items = ['all', 'teaching'].includes(type)
        ? taught.map((course) => ({
            id: 'teaching-' + course.id, type: 'teaching', title: course.title, summary: '更新授课材料',
            occurredAt: course.updatedAt, route: '/training/courses/' + course.id,
          })).sort((a, b) => b.occurredAt - a.occurredAt)
        : []
      return Response.json({ items, nextCursor: null })
    }
    return Response.json({
      id: user.id, userName: user.userName, bio: user.bio, avatar: user.avatar, role: user.role,
      registeredAt: user.registerTimeUtc, publicTeam: null,
      taughtCourses: taught.map(({ id, title }) => ({ id, title })),
    })
  }
}
