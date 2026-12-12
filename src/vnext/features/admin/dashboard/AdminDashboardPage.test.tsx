import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AdminDashboardPage } from './AdminDashboardPage'
import { deriveDashboardMetrics } from './dashboardSelectors'

const dashboard = vi.hoisted(() => vi.fn())
vi.mock('./useAdminDashboard', () => ({ useAdminDashboard: dashboard }))
vi.mock('../nodes/useNodeMetricHistory', () => ({ useNodeMetricHistory: () => ({ range: '24h' }) }))

const failed = { error: new Error('演示接口不可用') }
const state = {
  metrics: deriveDashboardMetrics(undefined, undefined, undefined),
  nodes: failed,
  images: failed,
  instances: failed,
  queue: failed,
  logs: failed,
  refresh: vi.fn(),
}

describe('运行概览', () => {
  it('合并重复错误并保留受影响的五个入口，仍可独立读取历史负载', () => {
    dashboard.mockReturnValue(state)
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    )
    expect(screen.getAllByText('演示接口不可用')).toHaveLength(1)
    expect(screen.getAllByRole('link')).toHaveLength(5)
    expect(screen.getByRole('link', { name: '日志' })).toHaveAttribute('href', '/admin/logs?level=Error')
    expect(screen.getByRole('link', { name: '镜像' })).toHaveAttribute('href', '/admin/images?status=2')
    expect(screen.queryByText('节点在线')).not.toBeInTheDocument()
    expect(screen.queryByText('CPU 使用率')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '近 24 小时' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: '刷新概览' }))
    expect(state.refresh).toHaveBeenCalledOnce()
  })

  it('部分失败时只保留成功读取的数据和独立链接', () => {
    dashboard.mockReturnValue({ ...state, nodes: { nodes: [] }, images: { images: [] } })
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    )
    expect(screen.getByText('活跃实例').parentElement).toHaveTextContent('—')
    expect(screen.getByText('异常镜像').parentElement).toHaveTextContent('0')
    expect(screen.getByText('节点在线').parentElement).toHaveTextContent('0 / 0')
    expect(screen.getByRole('link', { name: '管理节点' })).toHaveAttribute('href', '/admin/nodes')
    expect(screen.getAllByRole('link')).toHaveLength(5)
  })
})
