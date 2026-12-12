import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsPage } from './SettingsPage'

const { account, tokens, save, updateEmail, issueToken } = vi.hoisted(() => ({
  account: vi.fn(),
  tokens: vi.fn(),
  save: vi.fn(),
  updateEmail: vi.fn(),
  issueToken: vi.fn(),
}))
vi.mock('../account/useCurrentAccount', () => ({ useCurrentAccount: account, useAccountLogout: () => vi.fn() }))
vi.mock('./settingsApi', () => ({
  useApiTokens: tokens,
  settingsApi: { updateProfile: save, changeEmail: updateEmail, issueToken },
}))

const user = { userName: 'sample', bio: '简介', email: 'before@example.test' }
function page(section: string) {
  return (
    <MemoryRouter initialEntries={['/settings/' + section]}>
      <Routes>
        <Route path="/settings/:section" element={<SettingsPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('账户设置', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    account.mockReturnValue({ user, isTeacher: true, isAdmin: false, mutate: vi.fn() })
  })

  it('明确区分公开资料、内部资料与单独提交的邮箱，刷新时保留正在编辑的值', async () => {
    const mounted = render(page('profile'))
    expect(screen.getByRole('heading', { name: '公开资料' })).toBeVisible()
    expect(screen.getByRole('group', { name: '内部资料' })).toBeVisible()
    fireEvent.change(screen.getByLabelText('学号'), { target: { value: '123' } })
    fireEvent.change(screen.getByLabelText('登录邮箱'), { target: { value: 'after@example.test' } })
    account.mockReturnValue({ user: { ...user, bio: '新简介' }, mutate: vi.fn() })
    mounted.rerender(page('profile'))
    expect(screen.getByLabelText('学号')).toHaveValue('123')
    expect(screen.getByLabelText('登录邮箱')).toHaveValue('after@example.test')
    expect(screen.getByLabelText('个人简介')).toHaveValue('新简介')
    fireEvent.click(screen.getByRole('button', { name: '保存资料' }))
    expect(await screen.findByText('个人资料已保存。')).toBeVisible()
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ stdNumber: '123', bio: '新简介' }))
    expect(save.mock.calls[0][0]).not.toHaveProperty('email')
    expect(updateEmail).not.toHaveBeenCalled()
  })

  it('低权限访问 Token 深链时不请求令牌列表', () => {
    account.mockReturnValue({ user, isTeacher: false, isAdmin: false })
    render(page('tokens'))
    expect(screen.getByText(/仅对教师及更高权限开放/)).toBeVisible()
    expect(tokens).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: '创建 Token' })).not.toBeInTheDocument()
  })

  it('加载失败时可重试，不能误报没有令牌', () => {
    const mutate = vi.fn()
    tokens.mockReturnValue({ error: new Error('列表服务不可用'), mutate })
    render(page('tokens'))
    expect(screen.getByText('列表服务不可用')).toBeVisible()
    expect(screen.queryByText('暂无可展示的 API Token')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(mutate).toHaveBeenCalledOnce()
  })

  it('窄屏可展开同一令牌的授权范围与配额，并保留禁用状态', () => {
    const media = window.matchMedia('(max-width: 1180px)')
    const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue({ ...media, matches: true })
    try {
      tokens.mockReturnValue({
        data: [
          { id: '1', name: '测试令牌', scopes: ['assets:read'], requestsPerMinute: 5, expiresAt: 1000 },
          { id: '2', name: '另一令牌', revokedAt: 1000 },
        ],
      })
      render(page('tokens'))
      expect(screen.getAllByRole('columnheader')).toHaveLength(3)
      fireEvent.click(screen.getByText('授权与使用情况'))
      expect(within(screen.getByRole('table')).getByText('assets:read')).toBeVisible()
      expect(screen.getByText('5 / min')).toBeVisible()
      expect(screen.getByRole('button', { name: '撤销 测试令牌' })).toBeDisabled()
      expect(screen.queryByText('另一令牌')).not.toBeInTheDocument()
    } finally {
      matchMedia.mockRestore()
    }
  })

  it('令牌签发后只显示一次凭据，确认关闭后不再显示创建表单或明文', async () => {
    const mutate = vi.fn()
    tokens.mockReturnValue({ data: [], mutate })
    issueToken.mockResolvedValue('test-display-once')
    render(page('tokens'))
    fireEvent.click(screen.getByRole('button', { name: '创建 Token' }))
    fireEvent.change(screen.getByLabelText('名称'), { target: { value: '只读' } })
    fireEvent.click(screen.getByRole('button', { name: '确认创建' }))
    expect(await screen.findByText('test-display-once')).toBeVisible()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(mutate).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: '我已保存' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('test-display-once')).not.toBeInTheDocument()
  })

  it('签发响应缺少明文时提示核对列表，不显示成功弹窗', async () => {
    const mutate = vi.fn()
    tokens.mockReturnValue({ data: [], mutate })
    issueToken.mockResolvedValue('')
    render(page('tokens'))
    fireEvent.click(screen.getByRole('button', { name: '创建 Token' }))
    fireEvent.change(screen.getByLabelText('名称'), { target: { value: '只读' } })
    fireEvent.click(screen.getByRole('button', { name: '确认创建' }))
    expect(await screen.findByText(/未收到令牌明文/)).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(mutate).toHaveBeenCalledOnce()
  })

  it.each([true, false])('导入战队权限仅对管理员开放，当前管理资格为 %s', (isAdmin) => {
    account.mockReturnValue({ user, isTeacher: true, isAdmin })
    tokens.mockReturnValue({ data: [] })
    render(page('tokens'))
    expect(screen.getByText('暂无可展示的 API Token')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '创建 Token' }))
    expect(Boolean(screen.queryByText('导入战队'))).toBe(isAdmin)
  })
})
