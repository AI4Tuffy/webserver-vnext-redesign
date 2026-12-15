import { describe, expect, it } from 'vitest'
import { ImageStatus, ImageType, NodeStatus, OSType } from '@Api'
import type { GlobalInstanceInventory, GlobalInstanceItem, ImageTemplateSummary, NodeSummary } from '../api'
import { deriveDashboardMetrics, instancesNeedingAttention } from './dashboardSelectors'

describe('dashboard selectors', () => {
  it('uses allocated plus reserved capacity and preserves inventory coverage', () => {
    const nodes = [
      {
        status: NodeStatus.Online,
        isSchedulable: true,
        maxContainers: 10,
        allocatedContainers: 4,
        reservedContainers: 2,
        maxVms: 5,
        allocatedVms: 1,
        reservedVms: 1,
      },
    ] as NodeSummary[]
    const images = [
      { id: 1, status: ImageStatus.Error, imageType: ImageType.Docker, osType: OSType.Linux },
    ] as ImageTemplateSummary[]
    const inventory = {
      items: [{}, {}],
      loadedNodeIds: ['node-1'],
      totalNodes: 2,
    } as GlobalInstanceInventory

    expect(deriveDashboardMetrics(nodes, images, inventory)).toMatchObject({
      onlineNodes: 1,
      schedulableNodes: 1,
      docker: { value: 6, max: 10 },
      vm: { value: 2, max: 5 },
      activeInstances: 2,
      instanceCoverage: '1/2',
      imageErrors: 1,
    })
  })
})

it('prioritizes failures and labels expirations within the next 15 minutes', () => {
  const now = Date.now()
  const items = [
    { status: 'Running', expectedStopAt: null },
    { status: 'Running', expectedStopAt: now + 15 * 60_000 },
    { status: 'Running', expectedStopAt: now + 15 * 60_000 + 1 },
    { status: 'Running', expectedStopAt: now },
    { status: 'Failed', expectedStopAt: now - 1 },
  ] as GlobalInstanceItem[]
  expect(instancesNeedingAttention(items, now).map(({ status }) => status.label)).toEqual([
    '异常',
    '已到期',
    '即将到期',
  ])
})
