import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { NodeStatus } from '@Api'
import { AdminNodeDetailPage } from './AdminNodeDetailPage'

const load = vi.hoisted(() => vi.fn())
vi.mock('./useAdminNodes', async (original) => ({
  ...(await original<typeof import('./useAdminNodes')>()),
  useAdminNode: load,
}))
vi.mock('./useNodeMetricHistory', () => ({ useNodeMetricHistory: () => ({ range: '24h' }) }))

function mount(isLocal = false) {
  load.mockReturnValue({
    node: {
      id: 'a',
      name: '测试节点',
      hostAddress: 'localhost',
      agentPort: 0,
      status: NodeStatus.Online,
      lastHeartbeat: Date.now(),
      unschedulableReasons: [],
      isSchedulable: true,
      isLocal,
      cpuLoad: 0.15,
      memoryLoad: 0.8,
      usedCpuUnits: 30,
      totalCpuUnits: 60,
      usedMemoryMiB: 512,
      totalMemoryMiB: 4096,
      currentContainers: 2,
      currentVms: 0,
      allocatedContainers: 2,
      reservedContainers: 1,
      maxContainers: 10,
      allocatedVms: 0,
      reservedVms: 0,
      maxVms: 4,
      automaticCapacity: false,
      portPoolStart: 2000,
      portPoolEnd: 4000,
      totalPorts: 2001,
      usedPorts: 3,
    },
  })
  return render(
    <MemoryRouter initialEntries={['/admin/nodes/a?tab=agent']}>
      <Routes>
        <Route path="/admin/nodes/:nodeId" element={<AdminNodeDetailPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('节点详情', () => {
  it('保留唯一的同步入口、实时读数和当前选项的调度操作', () => {
    mount()
    expect(screen.getByRole('button', { name: '同步 Agent' })).toBeEnabled()
    expect(screen.getByText(/最后心跳/)).toBeVisible()
    expect(screen.getByText('15.0%')).toBeVisible()
    expect(screen.getByText('80.0%')).toBeVisible()
    expect(screen.getByText('3 / 10')).toBeVisible()
    expect(screen.getByRole('button', { name: '暂停调度' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: '容量' }))
    expect(screen.queryByRole('button', { name: '暂停调度' })).not.toBeInTheDocument()
    expect(screen.getByText('参与平台调度')).toBeVisible()
    expect(screen.getByRole('button', { name: '保存容量配置' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '网络' }))
    expect(screen.getByText('2000-4000')).toBeVisible()
    expect(screen.getByRole('progressbar', { name: '公网端口占用' })).toHaveAttribute('value', '3')
  })

  it('本地节点禁止同步 Agent 和注销', () => {
    mount(true)
    expect(screen.getByRole('button', { name: '同步 Agent' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '注销节点' })).toBeDisabled()
  })
})
