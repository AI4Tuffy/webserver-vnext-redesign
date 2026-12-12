import { render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { expect, it, vi } from 'vitest'
import { AwdpRoundStatus } from '@Api'
import { AdminAwdpPage } from './AdminAwdpPage'

const controller = vi.hoisted(() => vi.fn())
vi.mock('./useAdminAwdpController', () => ({ useAdminAwdpController: controller }))

function open(end: number, status = AwdpRoundStatus.Finished) {
  const game = { id: 7, title: '结业展', start: Date.now() - 60000, end }
  controller.mockReturnValue({
    operation: null, monitorState: 'offline', refresh: vi.fn(),
    snapshot: { services: [], instances: [], scoreboard: [], patches: [], status: { currentRound: 3, status } },
  })
  return render(
    <MemoryRouter initialEntries={['/records?tab=scoreboard']}>
      <Routes>
        <Route element={<Outlet context={{ game }} />}>
          <Route path="records" element={<AdminAwdpPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

it('归档页优先显示上榜队伍，隐藏不适用的准备提示并保留连接状态', () => {
  open(Date.now() - 1000)
  expect(screen.getByRole('heading', { name: 'AWDP 赛后记录' })).toBeVisible()
  expect(screen.getByText('上榜队伍')).toBeVisible()
  expect(screen.getByText('实时监视已断开')).toBeVisible()
  expect(screen.getByRole('button', { name: '刷新' })).toBeEnabled()
  expect(screen.queryByRole('button', { name: '开始 AWDP' })).toBeNull()
  expect(screen.queryByText(/开始 AWDP 前/)).toBeNull()
  expect(screen.getByRole('button', { name: 'AWDP 榜单' })).toHaveAttribute('aria-current', 'page')
})

it('轮次已结束且赛事尚未结束时保留管理视图和原有操作条件', () => {
  open(Date.now() + 60000)
  expect(screen.getByRole('heading', { name: 'AWDP 管理' })).toBeVisible()
  expect(screen.getByRole('button', { name: '开始 AWDP' })).toBeDisabled()
  expect(screen.getByRole('button', { name: '停止当前轮次' })).toBeDisabled()
})

it('总赛程过期但后端轮次仍在进行时不切成归档页', () => {
  open(Date.now() - 1000, AwdpRoundStatus.PatchPhase)
  expect(screen.getByRole('heading', { name: 'AWDP 管理' })).toBeVisible()
  expect(screen.getByRole('button', { name: '停止当前轮次' })).toBeEnabled()
})
