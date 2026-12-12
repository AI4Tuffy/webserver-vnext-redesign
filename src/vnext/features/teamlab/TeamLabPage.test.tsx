import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TeamLabPage } from './TeamLabPage'

const state = vi.hoisted(() => ({
  admin: true,
  api: { connection: vi.fn(), workspace: vi.fn(), saveConnection: vi.fn() },
}))

vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))
vi.mock('../account/useCurrentAccount', () => ({ useCurrentAccount: () => ({ isAdmin: state.admin }) }))
vi.mock('./api/netlabApi', () => ({ netlabApi: state.api }))
vi.mock('./workspace/Workspace', () => ({
  Workspace: ({ environmentId }: { environmentId: string }) => <span>{environmentId}</span>,
}))

function show(path = '/admin/teamlab') {
  return render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/teamlab/*" element={<TeamLabPage />} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  state.admin = true
  state.api.connection.mockResolvedValue({ configured: true, endpoint: '', projectName: '测试项目' })
  state.api.workspace.mockResolvedValue({ available: false, error: '底座暂时不可用' })
})

describe('组网管理入口', () => {
  it('首次配置仅有一个直达连接表单的操作，关闭不会发送任何配置', async () => {
    state.api.connection.mockResolvedValue({ configured: false, endpoint: '', projectName: '测试项目' })
    show()
    expect(await screen.findByText('尚未配置组网底座')).toBeVisible()
    expect(screen.getByRole('heading', { name: '组网环境' })).toBeVisible()
    expect(screen.queryByText('TEAMLAB')).toBeNull()
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: '连接底座' }))
    const dialog = within(screen.getByRole('dialog', { name: '连接底座' }))
    expect(dialog.getByRole('button', { name: '连接' })).toBeDisabled()
    fireEvent.click(dialog.getByRole('button', { name: '取消' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '连接底座' })).toHaveFocus())
    expect(state.api.saveConnection).not.toHaveBeenCalled()
  })

  it('已有配置仍可修改，保留实际不可用反馈和重试入口', async () => {
    show('/admin/teamlab/templates')
    expect(await screen.findByText('底座暂时不可用')).toBeVisible()
    expect(state.api.workspace).toHaveBeenCalledWith(expect.objectContaining({ section: 'templates' }))
    fireEvent.click(screen.getByRole('button', { name: '底座连接' }))
    const dialog = within(screen.getByRole('dialog', { name: '连接底座' }))
    expect(dialog.getByDisplayValue('测试项目')).toBeVisible()
    fireEvent.click(dialog.getByRole('button', { name: '取消' }))
    fireEvent.click(screen.getByRole('button', { name: '重新连接' }))
    await waitFor(() => expect(state.api.workspace).toHaveBeenCalledTimes(2))
    expect(state.api.saveConnection).not.toHaveBeenCalled()
  })

  it('底座配置读取失败可单独提示，不冒充环境连接失败或自行覆盖配置', async () => {
    state.api.connection.mockRejectedValue(new Error('读取失败'))
    state.api.workspace.mockResolvedValue({ available: true, environmentId: '已选环境' })
    show('/admin/teamlab?runtime=sample')
    expect(await screen.findByRole('alert')).toHaveTextContent('无法读取底座连接配置')
    expect(await screen.findByText('已选环境')).toBeVisible()
    expect(state.api.workspace).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'workbench', runtimeId: 'sample' })
    )
    expect(state.api.saveConnection).not.toHaveBeenCalled()
  })

  it('非管理员不请求连接设置，环境入口保留目标编号', async () => {
    state.admin = false
    state.api.workspace.mockResolvedValue({ available: true })
    show('/admin/teamlab?environment=sample')
    expect(await screen.findByText('sample')).toBeVisible()
    expect(state.api.connection).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /底座/ })).toBeNull()
  })
})
