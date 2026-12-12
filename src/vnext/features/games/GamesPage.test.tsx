import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GamesPage } from './GamesPage'
import { type GameCatalogItem, type GameListStatus, useGameCatalog } from './gameCatalog'

vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))
vi.mock('./gameCatalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./gameCatalog')>()),
  useGameCatalog: vi.fn(),
}))

function game(id: number, status: GameListStatus = 'ongoing'): GameCatalogItem {
  const start = new Date(2025, 11, 30, 9).getTime()
  const end = new Date(2026, 0, 1, 9).getTime()
  return { id, title: `公开赛 #${id}`, start, end, startsAt: start, endsAt: end, status }
}

function show(games: GameCatalogItem[], route = '/games') {
  vi.mocked(useGameCatalog).mockReturnValue({ games, isLoading: false, error: undefined, mutate: vi.fn() })
  render(
    <MemoryRouter initialEntries={[route]}>
      <GamesPage />
    </MemoryRouter>
  )
  return within(screen.getByRole('list', { name: '赛事列表' }))
}

afterEach(() => vi.restoreAllMocks())

describe('赛事目录', () => {
  it('首场仍占一个分页位置，翻页没有重复或遗漏', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const list = show(Array.from({ length: 11 }, (_, index) => game(index + 1)))
    const page = list.getAllByRole('link')
    expect(page).toHaveLength(10)
    expect(page[0]).toHaveAttribute('href', '/games/1')
    expect(list.getByText('查看赛事')).toBeVisible()
    expect(page.at(-1)).toHaveAttribute('href', '/games/10')

    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(list.getAllByRole('link')).toHaveLength(1)
    expect(list.getByRole('link')).toHaveAttribute('href', '/games/11')
    expect(list.queryByText('查看赛事')).toBeNull()
  })

  it('在没有进行中比赛时突出首场预告，保留上传海报、赛制和跨年日期', () => {
    const list = show([{ ...game(2, 'upcoming'), poster: '/cover.png', limit: 1 }, game(3, 'ended')])
    const lead = list.getByRole('link', { name: /公开赛 #2/ })
    expect(within(lead).getByText('查看赛事')).toBeVisible()
    expect(within(lead).getByRole('img')).toHaveAttribute('src', '/cover.png')
    expect(lead).toHaveTextContent('个人参赛')
    expect(lead.querySelectorAll('time')).toHaveLength(2)
    expect(lead).toHaveTextContent(/2025|2026/)
  })

  it('即时切换赛事状态也保留已输入的关键词，检索时只展示对应列表', () => {
    const list = show([game(1), { ...game(2), summary: '高校邀请' }, { ...game(3, 'ended'), summary: '邀请' }])
    const input = screen.getByRole('searchbox', { name: '搜索赛事' })
    fireEvent.change(input, { target: { value: '邀请' } })
    fireEvent.click(screen.getByRole('button', { name: /进行中/ }))
    expect(input).toHaveValue('邀请')
    expect(list.getByRole('link')).toHaveAttribute('href', '/games/2')
    expect(list.queryByText('查看赛事')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /即将开始/ }))
    expect(screen.getByText('没有符合条件的赛事')).toBeVisible()
  })

  it('查询尚未防抖提交就翻页时保留输入，并在筛选后的有效页范围内落位', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const list = show(Array.from({ length: 11 }, (_, index) => game(index + 1)))
    const input = screen.getByRole('searchbox', { name: '搜索赛事' })
    fireEvent.change(input, { target: { value: '#8' } })
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(input).toHaveValue('#8')
    expect(list.getByRole('link')).toHaveAttribute('href', '/games/8')
    expect(list.queryByText('查看赛事')).toBeNull()
  })

  it('仅有归档赛事时不选择重点场次', () => {
    const list = show([game(5, 'ended')])
    expect(list.getByRole('link')).toHaveAttribute('href', '/games/5')
    expect(list.queryByText('查看赛事')).toBeNull()
  })
})
