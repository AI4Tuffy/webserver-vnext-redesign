import { ImageStatus, NodeStatus } from '@Api'
import type { GlobalInstanceInventory, GlobalInstanceItem, ImageTemplateSummary, NodeSummary } from '../api'
import { instanceStatusMeta } from '../instances/instancePresentation'

export function deriveDashboardMetrics(
  nodes: NodeSummary[] | undefined,
  images: ImageTemplateSummary[] | undefined,
  inventory: GlobalInstanceInventory | undefined
) {
  const nodeList = nodes ?? []
  return {
    onlineNodes: nodeList.filter((node) => node.status === NodeStatus.Online || node.status === NodeStatus.Busy).length,
    totalNodes: nodeList.length,
    schedulableNodes: nodeList.filter((node) => node.isSchedulable).length,
    docker: {
      value: nodeList.reduce((sum, node) => sum + node.allocatedContainers + node.reservedContainers, 0),
      max: nodeList.reduce((sum, node) => sum + node.maxContainers, 0),
    },
    vm: {
      value: nodeList.reduce((sum, node) => sum + node.allocatedVms + node.reservedVms, 0),
      max: nodeList.reduce((sum, node) => sum + node.maxVms, 0),
    },
    activeInstances: inventory?.items.length ?? 0,
    instanceCoverage: inventory ? `${inventory.loadedNodeIds.length}/${inventory.totalNodes}` : '—',
    imageErrors: (images ?? []).filter((image) => image.status === ImageStatus.Error).length,
  }
}

export function instancesNeedingAttention(items: GlobalInstanceItem[], now = Date.now()) {
  const alerts = []
  for (const instance of items) {
    const status = instanceStatusMeta(instance)
    if (status.tone === 'danger') {
      alerts.push({ instance, status })
    } else if (instance.expectedStopAt !== null && instance.expectedStopAt <= now + 15 * 60_000) {
      const label = instance.expectedStopAt <= now ? '已到期' : '即将到期'
      alerts.push({ instance, status: { label, tone: 'warning' as const } })
    }
  }
  return alerts.sort(
    (a, b) =>
      Number(b.status.tone === 'danger') - Number(a.status.tone === 'danger') ||
      (a.instance.expectedStopAt ?? Infinity) - (b.instance.expectedStopAt ?? Infinity)
  )
}
