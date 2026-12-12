// 只供已登录的本地演示 GET 路由使用。所有读数来自一组内存样本，不创建节点或可访问的实例。
const minute = 60_000
const hour = 60 * minute
const fail = (status, title) => Response.json({ title }, { status })
const missing = (label) => fail(404, '找不到对应的演示' + label + '。')

function numberPage(rows, params, extra = {}) {
  const page = Number(params.get('page') ?? 1)
  const pageSize = Number(params.get('pageSize') ?? 20)
  const offset = (page - 1) * pageSize
  if (![page, pageSize].every((n) => Number.isSafeInteger(n) && n > 0) || !Number.isSafeInteger(offset)) {
    return fail(400, '无效的分页参数。')
  }
  return Response.json({ ...extra, page, pageSize, total: rows.length, items: rows.slice(offset, offset + pageSize) })
}

function cursorPage(rows, params, sizeKey) {
  const offset = Number(params.get('cursor') ?? params.get('skip') ?? 0)
  const count = Number(params.get(sizeKey) ?? (sizeKey === 'count' ? 50 : 20))
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(count) || count < 1) {
    return fail(400, '无效的游标或分页大小。')
  }
  const end = offset + count
  return Response.json({ items: rows.slice(offset, end), nextCursor: end < rows.length ? String(end) : null })
}

const registry = { enabled: false, address: '', namespace: 'demo', maxUploadSizeGb: 8 }
export function templates(now) {
  // 镜像类型、系统与状态分别沿用 ImageType、OSType、ImageStatus 的数值。
  return [
    ['练习通用环境', 0, 0, 0, 168, '基础课程与独立练习使用的轻量模板。', 'practice'],
    ['数据分析工作台', 1, 0, 0, 1856, '用于整理观测数据与复核实验记录。'],
    ['赛场计时服务', 0, 0, 0, 94, '赛事练习使用的只读服务副本。', 'arena'],
    ['文档校对桌面', 2, 1, 0, 3520, '供小组复查表格和文档的桌面环境。'],
    ['课程资料索引', 0, 0, 1, 242, '正在整理新学期的资料索引。', 'index'],
    ['旧版图像工作台', 3, 0, 2, 1104, '供历史课程回看使用。'],
    ['归档演示环境', 0, 0, 3, 76, '已完成迁移，等待移除旧副本。', 'archive'],
  ].map(([name, imageType, osType, status, mib, description, slug], index) => ({
    id: index + 1,
    name,
    imageType,
    osType,
    status,
    description,
    fileSize: mib * 1024 ** 2,
    uploadedAt: now - (index < 4 ? (30 - index * 4) * 24 * hour : (index - 3) * hour),
    errorMessage: status === 2 ? '归档文件不完整，未通过校验。' : null,
    registryUrl: slug ? 'registry.example.invalid/demo/' + slug + ':v1' : null,
    imageHash: null,
    canManage: false,
    supportsInstanceCredentials: false,
  }))
}

const nodeSpecs = [
  { id: '1', name: '赛场一号', host: 'arena', status: 1, containers: 16, vms: 4, cpu: 0.38, memory: 0.52 },
  { id: '2', name: '课程二号', host: 'class', status: 3, containers: 8, vms: 0, cpu: 0.72, memory: 0.79 },
  { id: '3', name: '协作三号', host: 'studio', status: 1, containers: 12, vms: 6, cpu: 0.24, memory: 0.36 },
  { id: '4', name: '备用四号', host: 'reserve', status: 2, containers: 12, vms: 4, cpu: 0.16, memory: 0.22 },
]
const hostAddress = (node) => node.host + '.example.invalid'
const offlineSince = (now) => now - 2 * hour
const roundLoad = (load) => Math.round(Math.max(0, Math.min(1, load)) * 1000) / 1000

function sample(node, timestamp) {
  // 日间课程与晚间练习错峰，内存占用随课后释放缓慢回落。
  const offset = Number(node.id)
  const m = timestamp / minute + offset * 11
  const local = (m + 8 * 60) % 1440
  const peak = (midpoint, spread) => Math.exp(-(((local - midpoint) / spread) ** 2))
  const activity = 0.18 * peak(615, 70) + 0.22 * peak(900, 94) + 0.13 * peak(1240, 48)
  return {
    cpuLoad: roundLoad(node.cpu - 0.09 + activity + 0.043 * Math.sin(m / 16) + 0.038 * Math.cos(m / (1 + offset))),
    memoryLoad: roundLoad(
      node.memory - 0.06 + 0.14 * peak(760, 310) + 0.08 * peak(1190, 170) + 0.024 * Math.cos(m / 18)
    ),
  }
}

function history(params, now, snapshotTime) {
  const range = params.get('range') ?? '24h'
  const windows = { '1h': [60, 60], '24h': [300, 288], '7d': [1800, 336] }
  if (!Object.hasOwn(windows, range)) return fail(400, '不支持的时间范围。')
  const nodeId = params.get('nodeId')
  const nodes = nodeId ? nodeSpecs.filter((node) => node.id === nodeId) : nodeSpecs
  if (!nodes.length) return missing('节点')
  const [intervalSeconds, length] = windows[range]
  const step = intervalSeconds * 1000
  const toUtc = Math.floor(now / step) * step
  const fromUtc = toUtc - step * length
  const points = Array.from({ length }, (_, index) => {
    const timestamp = fromUtc + index * step
    const live = nodes.filter((node) => node.status !== 2 || timestamp < offlineSince(snapshotTime))
    const loads = live.map((node) => sample(node, timestamp))
    const average = (key) =>
      loads.length ? roundLoad(loads.reduce((sum, value) => sum + value[key], 0) / loads.length) : null
    return {
      timestamp,
      nodeCount: loads.length,
      sampleCount: loads.length * (intervalSeconds / 10),
      cpuLoad: average('cpuLoad'),
      memoryLoad: average('memoryLoad'),
    }
  })
  return Response.json({ fromUtc, toUtc, intervalSeconds, points })
}

function nodeSummary(node, resources, queue, now, snapshotTime) {
  const active = resources.filter((row) => row.isActive)
  const containers = active.filter((row) => row.kind === 'container').length
  const vms = active.filter((row) => row.kind === 'vm').length
  const reserved = queue.filter(
    (task) => task.targetNodeId === node.id && ['scheduled', 'running'].includes(task.statusKey)
  )
  const offline = node.status === 2
  const teamLab = node.id === '3'
  const schedulable = node.status === 1
  const heartbeat = offline ? offlineSince(snapshotTime) : now - Number(node.id) * 3200
  const load = sample(node, heartbeat)
  const totalCpuUnits = node.vms ? 160 : 80
  const totalMemoryMiB = node.vms ? 32768 : 16384
  const usedCpuUnits = offline ? 0 : Math.round(load.cpuLoad * totalCpuUnits)
  const usedMemoryMiB = offline ? 0 : Math.round(load.memoryLoad * totalMemoryMiB)
  const blocked = offline ? '节点维护中，暂无新心跳。' : !schedulable ? '课程资源已满，暂停接收新任务。' : null
  return {
    id: node.id,
    name: node.name,
    hostAddress: hostAddress(node),
    status: node.status,
    capabilities: node.vms ? 3 : 1,
    ...load,
    automaticCapacity: false,
    currentContainers: containers,
    allocatedContainers: containers,
    maxContainers: node.containers,
    reservedContainers: reserved.reduce((sum, task) => sum + task.dockerSlots, 0),
    currentVms: vms,
    allocatedVms: vms,
    maxVms: node.vms,
    reservedVms: reserved.reduce((sum, task) => sum + task.vmSlots, 0),
    totalCpuUnits,
    usedCpuUnits,
    availableCpuUnits: totalCpuUnits - usedCpuUnits,
    totalMemoryMiB,
    usedMemoryMiB,
    availableMemoryMiB: totalMemoryMiB - usedMemoryMiB,
    usedPorts: 0,
    totalPorts: 100,
    portPoolStart: 30000,
    portPoolEnd: 30099,
    portPoolMode: '本地演示',
    lastHeartbeat: heartbeat,
    isSchedulable: schedulable,
    isLocal: node.id === '1',
    agentPort: 5001,
    teamLabNetworkEnabled: teamLab,
    teamLabTunnelStatus: teamLab ? 3 : 1,
    teamLabTunnelIp: null,
    teamLabTunnelLastHandshake: teamLab ? heartbeat : null,
    teamLabTunnelLastError: null,
    teamLabTunnelConfigVersion: 0,
    agentVersion: 'demo-1.0',
    agentBinarySha256: null,
    capabilityManifestSchemaVersion: 1,
    capabilityHash: null,
    capabilityObservedAt: heartbeat - minute,
    agentFeatures: node.vms ? ['Docker', 'KVM'] : ['Docker'],
    agentExecutionLimits: null,
    teamLabFabricIp: null,
    teamLabFabricStatus: teamLab ? 3 : 1,
    canHostTeamLab: teamLab,
    canHostTeamLabFabric: teamLab,
    canHostTeamLabDocker: teamLab,
    canHostTeamLabVm: teamLab,
    unschedulableReasons: blocked ? [blocked] : [],
    unschedulableByCapability: {
      docker: blocked,
      kvm: node.vms ? blocked : '未启用虚拟机',
      teamLabNetwork: null,
      teamLabDocker: null,
      teamLabVm: null,
    },
    schedulableCapabilities: schedulable ? ['Docker', 'KVM'] : [],
  }
}

function resourceSamples(now, game, practice, images) {
  const groups = game.scoreboard.items
  const challenges = game.source.challenges
  const labels = { container: '容器', vm: '工作台', teamlab: '协作空间', pentest: '综合练习' }
  const layout = [
    {
      node: '1',
      active: ['vm', ...Array(8).fill('container')],
      past: ['container', 'vm', 'container', 'vm', 'container'],
    },
    { node: '2', active: Array(8).fill('container'), past: ['container', 'container'] },
    { node: '3', active: ['teamlab', 'pentest', 'vm', 'container', 'vm'], past: ['teamlab', 'vm'] },
    { node: '4', active: [], past: ['vm', 'container'] },
  ]
  return layout
    .flatMap(({ node, active, past }) =>
      [...active, ...past].map((kind, index) => {
        const isActive = index < active.length
        const isGame = node === '1' || node === '4'
        const team = isGame || kind === 'teamlab' ? groups[index % groups.length] : null
        const selection = isGame ? challenges : practice
        const question = selection[index % selection.length]
        const template = kind === 'container' ? images[isGame ? 2 : 0] : images[index % 2 ? 3 : 1]
        const duration = 9 + index * 7 + Number(node) * 3
        const stoppedAt = isActive ? null : now - (3 + index) * hour
        const startedAt = (stoppedAt ?? now) - duration * minute
        const soon = (node === '1' && index === 0) || (node === '2' && index === 2)
        const display = kind === 'teamlab' ? team?.name : question?.title
        return {
          nodeId: node,
          kind,
          id: 'sample-' + node + '-' + (index + 1),
          name: [display, labels[kind]].filter(Boolean).join(' · '),
          isActive,
          status: isActive ? 'Running' : index % 2 ? 'Stopped' : 'Destroyed',
          startedAt,
          stoppedAt,
          expectedStopAt: isActive ? now + (soon ? 5 + index : 40 + index * 3) * minute : null,
          duration: duration + ' 分钟',
          image: template.name,
          runtimeId: null,
          entry: null,
          ip: null,
          port: null,
          gameId: isGame ? game.info.id : null,
          gameTitle: isGame ? game.info.title : null,
          challengeId: question?.id ?? null,
          challengeTitle: question?.title ?? null,
          challengeCategory: question?.category ?? null,
          teamId: team?.id ?? null,
          teamName: team?.name ?? null,
          userId: null,
          userName: null,
          providerName: kind === 'container' ? 'Docker' : 'KVM',
          osType: template.osType ? 'Windows' : 'Linux',
        }
      })
    )
    .sort((a, b) => b.startedAt - a.startedAt)
}

function resourcePage(node, resources, params) {
  const type = params.get('type') ?? 'all'
  const status = params.get('status') ?? 'all'
  if (!['all', 'active', 'history'].includes(status)) return fail(400, '无效的资源状态。')
  const filtered = resources.filter(
    (row) => (type === 'all' || row.kind === type) && (status === 'all' || row.isActive === (status === 'active'))
  )
  const count = (kind) => filtered.filter((row) => row.kind === kind).length
  return numberPage(filtered, params, {
    nodeId: node.id,
    nodeName: node.name,
    runningCount: filtered.filter((row) => row.isActive).length,
    containerCount: count('container'),
    vmCount: count('vm'),
    teamLabCount: count('teamlab'),
    pentestCount: count('pentest'),
  })
}

function legacyInstances(resources) {
  const data = resources
    .filter((row) => row.isActive && row.kind === 'container' && row.gameId)
    .map((row) => ({
      containerGuid: row.id,
      startedAt: row.startedAt,
      expectStopAt: row.expectedStopAt,
      image: row.image,
      challenge: { id: row.challengeId, title: row.challengeTitle, category: row.challengeCategory },
      team: { id: row.teamId, name: row.teamName },
    }))
  return Response.json({ data, length: data.length, total: data.length })
}

// 同一任务生成列表、详情与关联日志，状态编号对应 DeploymentQueueTicketStatus。
const stages = [
  ['pending', '等待中', 0, '已进入队列。', 'runtime.ticket.enqueued', 'Pending'],
  ['scheduling', '调度中', 2, '正在等待可用容量。', 'runtime.scheduling.started', 'Started'],
  ['scheduled', '已分配', 6, '已预留工作台，等待节点确认。', 'runtime.scheduling.assigned', 'Pending'],
  ['running', '执行中', 7, '正在准备练习容器。', 'runtime.execution.started', 'Started'],
  ['completed', '已完成', 17, '环境已就绪。', 'runtime.execution.succeeded', 'Succeeded'],
  ['failed', '失败', 18, '模板归档校验未通过。', 'runtime.execution.failed', 'Failed'],
  ['cancelled', '已取消', 19, '本次申请已取消，未占用资源。', 'runtime.ticket.cancelled', 'Cancelled'],
]

function deploymentSamples(now, resources, images) {
  const working = [3, 2, 0, 5, 1, 6].map((status, index) => {
    const vm = status === 2 || status === 5
    return {
      status,
      createdAt: now - (index + 1) * minute,
      nodeId: status === 3 ? '1' : vm ? '3' : null,
      kind: vm ? 'vm' : 'container',
      image: images[status === 5 ? 5 : vm ? 1 : 0].name,
      name: ['赛场 · 复核练习', '校对桌面', '课程 · 第三组', '历史图像资料', '课程 · 第二组', '课程 · 第一组'][index],
    }
  })
  const launched = resources.map((resource, index) => ({
    ...resource,
    status: 4,
    createdAt: resource.startedAt - (resource.kind === 'container' ? 16 : 58) * 1000 - ((index * 7) % 29) * 1000,
  }))
  return [...working, ...launched]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((row, index) => {
      const node = nodeSpecs.find((item) => item.id === row.nodeId)
      const [statusKey, statusLabel, stage, stageMessage] = stages[row.status]
      const [kind, typeLabel] =
        row.kind === 'container'
          ? row.gameId
            ? [1, '赛事容器']
            : [2, '练习容器']
          : row.kind === 'teamlab'
            ? [7, 'TeamLab']
            : [6, '虚拟机']
      const waiting = row.status < 2
      const queuePosition = waiting ? (row.status === 1 ? 1 : 2) : 0
      const serial = String(index + 1).padStart(3, '0')
      const owner = row.teamName ?? '平台调度'
      return {
        id: 'demo-' + serial,
        correlationId: 'correlation-' + serial,
        ticketId: 'ticket-' + serial,
        targetId: row.id ?? null,
        kind,
        operation: 1,
        actionLabel: '创建',
        typeLabel,
        requestLabel: row.name,
        ownerLabel: owner,
        subjectDisplayName: owner,
        gameLabel: row.gameTitle ?? null,
        challengeLabel: row.challengeTitle ?? null,
        resourceDisplayName: row.name,
        image: row.image,
        targetNodeId: node?.id ?? null,
        targetNodeName: node?.name ?? null,
        targetNodeHost: node ? hostAddress(node) : null,
        targetNodeLabel: node?.name ?? '尚未分配',
        status: row.status,
        statusKey,
        statusLabel,
        stage,
        stageMessage,
        dockerSlots: row.status === 3 ? 1 : 0,
        vmSlots: row.status === 2 ? 1 : 0,
        queuePosition,
        peopleAhead: Math.max(0, queuePosition - 1),
        createdAt: row.createdAt,
        startedAt: waiting || row.status === 6 ? null : row.createdAt + 5000,
        completedAt: row.status === 4 ? row.startedAt : row.status > 4 ? row.createdAt + 40_000 : null,
        errorMessage: row.status === 5 ? images[5].errorMessage : null,
        errorCategory: row.status === 5 ? 'ImageTransfer' : null,
        errorCode: row.status === 5 ? 'archive_incomplete' : null,
        retryable: row.status === 5 ? false : null,
      }
    })
}

function logSamples(now, tasks, images, profile) {
  const entries = []
  function add(time, eventCode, outcome, msg, fields) {
    const id = entries.length + 1
    entries.push({
      id,
      time,
      eventCode,
      outcome,
      msg,
      status: null,
      ip: null,
      name: null,
      level: outcome === 'Failed' ? 'Error' : 'Information',
      actorKind: 'System',
      logger: 'Demo.Resources',
      correlationId: 'sample-log-' + id,
      ...fields,
    })
  }
  for (const task of tasks) {
    const link = {
      workerNodeId: task.targetNodeId,
      workerNodeName: task.targetNodeName,
      correlationId: task.correlationId,
      deploymentTicketId: task.ticketId,
      resourceType: 'deployment-ticket',
      resourceId: task.ticketId,
      resourceDisplayName: task.requestLabel,
    }
    if (task.status !== 0) add(task.createdAt, 'runtime.ticket.enqueued', 'Pending', '已收到环境申请。', link)
    const [, , , message, code, outcome] = stages[task.status]
    add(task.completedAt ?? task.startedAt ?? task.createdAt, code, outcome, task.errorMessage ?? message, {
      ...link,
      errorCategory: task.errorCategory,
      errorCode: task.errorCode,
      retryable: task.retryable,
      detail: { stage: task.stage, image: task.image },
    })
  }
  for (const node of nodeSpecs) {
    const link = {
      workerNodeId: node.id,
      workerNodeName: node.name,
      resourceType: 'worker-node',
      resourceId: node.id,
      resourceDisplayName: node.name,
    }
    if (node.status === 2) {
      add(offlineSince(now), 'node.offline', 'Observed', '备用节点进入维护。', { ...link, level: 'Warning' })
      add(offlineSince(now) + minute, 'agent.inventory.unavailable', 'Failed', '维护期间未收到资源清单。', {
        ...link,
        actorKind: 'Agent',
        errorCategory: 'NodeUnavailable',
        errorCode: 'node_offline',
        retryable: true,
      })
    } else if (node.status === 3) {
      add(now - 100_000, 'runtime.capacity.blocked', 'Blocked', '课程二号无空闲槽位。', {
        ...link,
        level: 'Warning',
        errorCategory: 'Capacity',
        errorCode: 'no_slots',
        retryable: true,
      })
    } else {
      add(now - Number(node.id) * 25_000, 'runtime.capacity.reconciled', 'Observed', '节点资源计数一致。', link)
    }
  }
  const image = images[5]
  add(now - 5 * minute, 'image.distribution.failed', 'Failed', image.errorMessage, {
    resourceType: 'image-template',
    resourceId: String(image.id),
    resourceDisplayName: image.name,
    errorCategory: 'ImageTransfer',
    errorCode: 'archive_incomplete',
    retryable: false,
  })
  add(now - 35_000, 'image.verify.started', 'Started', '核对课程资料索引。', {
    actorKind: 'User',
    actorUserId: profile.userId,
    actorDisplayName: profile.userName,
    resourceType: 'image-template',
    resourceId: String(images[4].id),
    resourceDisplayName: images[4].name,
  })
  return entries.sort((a, b) => b.time - a.time || b.id - a.id)
}

function readLogs(logs, params) {
  const level = params.get('level') ?? 'All'
  const filters = ['correlationId', 'workerNodeId', 'deploymentTicketId', 'eventCode', 'resourceType', 'resourceId']
  const scoped = logs.filter(
    (log) =>
      (level === 'All' || level === log.level) &&
      filters.every((key) => !params.get(key) || params.get(key) === log[key])
  )
  return cursorPage(scoped, params, 'count')
}

function readImages(images, params) {
  const search = params.get('search')?.trim().toLowerCase()
  const rows = images.filter(
    (image) =>
      ['osType', 'imageType', 'status'].every((key) => !params.get(key) || params.get(key) === String(image[key])) &&
      (!search ||
        [image.name, image.description, image.registryUrl].some((value) => value?.toLowerCase().includes(search)))
  )
  return numberPage(rows, params)
}

export function createDemoResources({ now, game, profile, practice }) {
  const images = templates(now)
  const started = Date.now()
  function snapshot(time) {
    const resources = resourceSamples(time, game, practice, images)
    const queue = deploymentSamples(time, resources, images)
    return { time, resources, queue, logs: logSamples(time, queue, images, profile) }
  }
  let current = snapshot(now)
  return (url) => {
    const { pathname: path, searchParams: params } = url
    // 每五分钟整体更换演示快照，避免过期实例与仍在排队的演示任务越积越久。
    const sampleTime = now + Math.floor((Date.now() - started) / 10_000) * 10_000
    if (sampleTime - current.time >= 5 * minute) current = snapshot(sampleTime)
    const { resources, queue, logs } = current
    if (path === '/api/admin/logs') return readLogs(logs, params)
    if (path === '/api/admin/instances') return legacyInstances(resources)
    if (path === '/api/v1/image-templates') return readImages(images, params)
    if (path === '/api/v1/image-templates/docker-registry') return Response.json(registry)
    const imageRoute = path.match(/^\/api\/v1\/image-templates\/(\d+)(\/remote-access)?$/)
    if (imageRoute) {
      const template = images.find((item) => item.id === Number(imageRoute[1]))
      if (!template) return missing('模板')
      if (!imageRoute[2]) return Response.json(template)
      const protocol = template.imageType === 0 ? 1 : template.osType === 1 ? 3 : 2
      return Response.json({ enabled: false, protocol, port: 0, username: null, hasCredential: false, updatedAt: null })
    }
    const deploymentRoute = path.match(/^\/api\/v1\/deployment-(targets|queue)(?:\/([^/]+))?$/)
    if (deploymentRoute) {
      if (deploymentRoute[2]) {
        const task = queue.find((item) => item.id === deploymentRoute[2])
        return task ? Response.json(task) : missing('任务')
      }
      const status = params.get('status')?.toLowerCase()
      const tasks = status && status !== 'all' ? queue.filter((task) => task.statusKey === status) : queue
      return deploymentRoute[1] === 'targets' ? numberPage(tasks, params) : cursorPage(tasks, params, 'pageSize')
    }
    // 与前端 10 秒轮询对齐，演示服务运行超过一分钟后仍能看到有效心跳。
    if (path === '/api/v1/nodes/metrics/history') return history(params, sampleTime, current.time)
    const itemsFor = (node) => resources.filter((item) => item.nodeId === node.id)
    const summary = (node) => nodeSummary(node, itemsFor(node), queue, sampleTime, current.time)
    if (path === '/api/v1/nodes') return Response.json(nodeSpecs.map(summary))
    const nodeRoute = path.match(/^\/api\/v1\/nodes\/([^/]+)(\/resources)?$/)
    if (!nodeRoute) return null
    const node = nodeSpecs.find((item) => item.id === nodeRoute[1])
    if (!node) return missing('节点')
    return nodeRoute[2] ? resourcePage(node, itemsFor(node), params) : Response.json(summary(node))
  }
}
