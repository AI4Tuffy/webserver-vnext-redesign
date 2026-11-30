import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TeamsPage } from './TeamsPage'

const api = vi.hoisted(() => ({
  useCurrentTeams: vi.fn(),
  useTeamDetails: vi.fn(),
  useTeamJoinRequests: vi.fn(),
  useTeamInviteCode: vi.fn(),
  useTeamSearch: vi.fn(),
  teamApi: {},
}))
vi.mock('./teamApi', () => api)
vi.mock('../account/useCurrentAccount', () => ({
  useCurrentAccount: () => ({ isAuthenticated: true, user: { userId: 'self' } }),
}))
vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: () => {} }))

const teams = [
  { id: 11, name: '墨线', members: [{ id: 'self', userName: '林', captain: true }] },
  {
    id: 22,
    name: '星图',
    members: [
      { id: 'self', userName: '林', captain: false },
      { id: 'another', userName: '云', captain: true },
    ],
  },
]
function History() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <output aria-label="当前地址">{location.pathname + location.search}</output>
      <button onClick={() => navigate(-1)}>历史后退</button>
    </>
  )
}
function open(url = '/teams') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <TeamsPage />
      <History />
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  api.useCurrentTeams.mockReturnValue({ data: teams })
  api.useTeamDetails.mockImplementation((id) => ({ data: teams.find((t) => t.id === id) }))
  api.useTeamInviteCode.mockReturnValue({})
  api.useTeamJoinRequests.mockReturnValue({ data: [] })
  api.useTeamSearch.mockReturnValue({})
})
afterEach(() => vi.restoreAllMocks())

describe('战队协作工作区', () => {
  it('在手机列表和详情间切换并归还焦点，浏览器后退还原选中战队', async () => {
    const media = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...media(query),
      matches: query.includes('960px'),
    }))
    open()
    const list = screen.getByRole('navigation', { name: '选择战队' })
    const choose = within(list).getByRole('button', { name: /星图/ })
    fireEvent.click(choose)
    expect(screen.getByLabelText('当前地址')).toHaveTextContent('/teams?team=22')
    expect(choose).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(screen.getByRole('heading', { name: '星图' })).toHaveFocus())
    expect(screen.queryByRole('button', { name: '设置' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '成员', exact: true }))
    expect(screen.getByRole('table', { name: '成员名册' })).toBeVisible()
    expect(screen.getByLabelText('当前地址')).toHaveTextContent('tab=members')
    fireEvent.click(screen.getByRole('button', { name: '返回战队列表' }))
    await waitFor(() => expect(choose).toHaveFocus())
    expect(screen.getByLabelText('当前地址')).toHaveTextContent(/^\/teams$/)
    fireEvent.click(screen.getByRole('button', { name: '历史后退' }))
    expect(screen.getByRole('table', { name: '成员名册' })).toBeVisible()
    expect(choose).toHaveAttribute('aria-pressed', 'true')
  })

  it('尊重角色限制，允许队长从深链接查看待审核申请', () => {
    const view = open('/teams?team=22&tab=settings')
    expect(screen.queryByRole('button', { name: '设置' })).toBeNull()
    expect(screen.getByRole('button', { name: '概览' })).toHaveAttribute('aria-pressed', 'true')
    expect(api.useTeamInviteCode).toHaveBeenLastCalledWith(22, false)
    expect(api.useTeamJoinRequests).toHaveBeenLastCalledWith(22, false)
    view.unmount()
    open('/teams?team=11&tab=requests')
    expect(screen.getByRole('button', { name: '加入申请' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('暂无待处理申请')).toBeVisible()
    expect(api.useTeamJoinRequests).toHaveBeenLastCalledWith(11, true)
  })

  it('邀请码和公开搜索各自打开相应表单', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: '邀请码加入' }))
    const dialog = screen.getByRole('dialog', { name: '加入战队' })
    expect(within(dialog).getByRole('textbox', { name: /邀请码/ })).toBeVisible()
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }))
    fireEvent.click(screen.getByRole('button', { name: '搜索公开战队' }))
    expect(within(dialog).getByRole('searchbox', { name: '战队名称或 ID' })).toBeVisible()
  })
})
