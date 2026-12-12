import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type DetailedGameInfoModel, ParticipationStatus } from '@Api'
import { GameDetailPage } from './GameDetailPage'
import { GameTimeline } from './GameFacts'

const state = vi.hoisted(() => ({
  authenticated: true,
  game: {} as DetailedGameInfoModel,
  checkError: false,
  join: vi.fn(),
  leave: vi.fn(),
}))

vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))
vi.mock('../account/useCurrentAccount', () => ({
  useCurrentAccount: () => ({ isAuthenticated: state.authenticated }),
}))
vi.mock('./gamePlayerApi', () => ({
  usePlayerGame: () => ({ data: state.game, mutate: vi.fn() }),
  usePlayerTeams: () => ({ data: [{ id: 7, name: '墨线', members: [] }] }),
  useGameNotices: () => ({ data: [] }),
  useGameJoinCheck: () => (state.checkError ? { error: new Error('读取失败') } : { data: {}, mutate: vi.fn() }),
  gamePlayerApi: { join: state.join, leave: state.leave },
}))

function show() {
  render(
    <MemoryRouter initialEntries={['/games/1']}>
      <Routes>
        <Route path="/games/:gameId" element={<GameDetailPage />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  state.authenticated = true
  state.checkError = false
  state.game = { id: 1, title: '公开赛', start: Date.now() - 30_000, end: Date.now() + 40_000 }
  state.join.mockReset()
  state.leave.mockReset()
})

describe('赛事详情与入场凭证', () => {
  it('跨过开赛时点后切换剩余时间，临近截止不提前显示零秒', () => {
    const start = 1_000
    const end = 20_000
    const { rerender } = render(<GameTimeline state="upcoming" start={start} end={end} now={920} />)
    expect(screen.getByRole('timer')).toHaveTextContent('距开始0分钟1秒')
    rerender(<GameTimeline state="ongoing" start={start} end={end} now={start} />)
    expect(screen.getByRole('timer')).toHaveTextContent('剩余0分钟19秒')
    rerender(<GameTimeline state="ended" start={start} end={end} now={end} />)
    expect(screen.queryByRole('timer')).toBeNull()
  })

  it('时间轴独占倒计时，临近结束时可读取秒数，票根保留参赛与排名入口', () => {
    state.game.status = ParticipationStatus.Accepted
    show()
    expect(screen.getByRole('timer')).toHaveTextContent(/剩余.*秒/)
    expect(screen.getAllByText('进行中')).toHaveLength(1)
    expect(screen.queryByText('距离结束')).toBeNull()
    expect(screen.getByRole('link', { name: /进入CTF 题目/ })).toHaveAttribute('href', '/games/1/challenges')
    expect(screen.getByRole('link', { name: '积分榜' })).toHaveAttribute('href', '/games/1/scoreboard')
  })

  it('结束时访客可进入公开结果，保留登录返回路径但不再提示报名', () => {
    state.authenticated = false
    state.game.end = Date.now() - 1000
    show()
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.queryByText('登录后报名')).toBeNull()
    expect(screen.getByRole('link', { name: /登录查看参赛状态/ })).toHaveAttribute(
      'href',
      '/account/login?returnUrl=/games/1'
    )
    expect(screen.getByRole('link', { name: '积分榜' })).toBeVisible()
  })

  it('报名检查失败时给出明确反馈，避免停留在加载态', () => {
    state.checkError = true
    show()
    fireEvent.click(screen.getByRole('button', { name: '报名参赛' }))
    const dialog = within(screen.getByRole('dialog', { name: '报名参赛' }))
    expect(dialog.getByRole('alert')).toHaveTextContent('未能读取报名信息')
    expect(dialog.getByRole('button', { name: '提交报名' })).toBeDisabled()
  })

  it('撤回失败时在确认对话框中展示错误，仍可取消或重试', async () => {
    state.game.status = ParticipationStatus.Pending
    state.leave.mockRejectedValue(new Error('报名已经锁定'))
    show()
    fireEvent.click(screen.getByRole('button', { name: '撤回报名' }))
    const dialog = within(screen.getByRole('dialog', { name: /确认撤回/ }))
    fireEvent.click(dialog.getByRole('button', { name: '撤回报名' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('报名已经锁定')
    expect(dialog.getByRole('button', { name: '取消' })).toBeEnabled()
    expect(dialog.getByRole('button', { name: '撤回报名' })).toBeEnabled()
    expect(state.leave).toHaveBeenCalledWith(1)
  })

  it('提交错误显示在报名对话框内，原表单仍然可编辑', async () => {
    state.join.mockRejectedValue(new Error('队伍人数超限'))
    show()
    fireEvent.click(screen.getByRole('button', { name: '报名参赛' }))
    const dialog = within(screen.getByRole('dialog', { name: '报名参赛' }))
    fireEvent.click(dialog.getByRole('button', { name: '提交报名' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('队伍人数超限')
    expect(dialog.getByRole('button', { name: '提交报名' })).toBeEnabled()
    expect(state.join).toHaveBeenCalledWith(1, { teamId: 7, divisionId: null, inviteCode: null })
  })
})
