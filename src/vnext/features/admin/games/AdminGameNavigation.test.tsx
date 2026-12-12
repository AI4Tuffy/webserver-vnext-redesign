import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { GameType } from '@Api'
import { AdminGamesPage } from './AdminGamesPage'
import { AdminGamePhasesPage } from './phases/AdminGamePhasesPage'

const { games, phases } = vi.hoisted(() => ({ games: vi.fn(), phases: vi.fn() }))
vi.mock('./useAdminGames', () => ({ useAdminGames: games }))
vi.mock('./useGameOperations', () => ({ useAdminGamePhases: phases }))

const game = { id: 46, gameType: GameType.Jeopardy, title: '测试赛', start: 1_800_000_000_000, end: 1_800_086_400_000 }

function renderGameRoute(url = '/admin/games') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/admin/games" element={<AdminGamesPage />} />
        <Route path="/admin/games/46" element={<Outlet context={{ game }} />}>
          <Route path="info" element={<h1>比赛信息</h1>} />
          <Route path="phases" element={<AdminGamePhasesPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('赛事管理列表和阶段入口', () => {
  it('读取失败时保留筛选和重试，不产生虚假统计和空列表', () => {
    const mutate = vi.fn()
    games.mockReturnValue({ error: new Error('连接错误'), mutate })
    renderGameRoute()
    expect(screen.getByText('连接错误')).toBeVisible()
    expect(screen.queryByText('比赛总数')).not.toBeInTheDocument()
    expect(screen.queryByText('没有匹配比赛')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: '筛选赛制' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(mutate).toHaveBeenCalledOnce()
  })

  it('已加载空数据时仍明确显示零值', () => {
    games.mockReturnValue({ page: { items: [], total: 0 } })
    renderGameRoute()
    expect(screen.getByText('比赛总数').parentElement).toHaveTextContent('0')
    expect(screen.getByText('没有匹配比赛')).toBeVisible()
  })

  it('保留缓存并提示过期，只用一处键盘可达的行入口进入原比赛深链', () => {
    games.mockReturnValue({ page: { items: [game], total: 1 }, error: new Error('读取超时') })
    renderGameRoute()
    expect(screen.getByRole('alert')).toHaveTextContent('当前显示上次读取的数据')
    const row = screen.getByRole('row', { name: /测试赛/ })
    expect(within(row).queryByRole('button')).not.toBeInTheDocument()
    expect(row).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(row, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: '比赛信息' })).toBeVisible()
  })

  it('仅列一次各阶段并按开始时间排序，多操作行只接受显式编辑和删除', () => {
    const first = {
      id: 1,
      gameId: 46,
      name: '开场阶段',
      startTime: game.start,
      endTime: game.start + 3600000,
      ctfEnabled: true,
    }
    const second = { ...first, id: 2, name: '结束阶段', startTime: first.endTime, endTime: game.end }
    phases.mockReturnValue({ phases: [second, first], mutate: vi.fn() })
    renderGameRoute('/admin/games/46/phases')
    expect(screen.getAllByText('开场阶段')).toHaveLength(1)
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows[1]).toHaveTextContent('开场阶段')
    expect(rows[2]).toHaveTextContent('结束阶段')
    expect(rows[1]).not.toHaveAttribute('tabindex')
    fireEvent.click(rows[1])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '删除 开场阶段' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: '编辑 开场阶段' }))
    expect(screen.getByRole('dialog', { name: '编辑 开场阶段' })).toBeVisible()
  })
})
