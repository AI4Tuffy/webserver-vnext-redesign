import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PracticeBrowsePage } from './PracticeBrowsePage'

const mocks = vi.hoisted(() => ({ page: vi.fn() }))
vi.mock('./api/practiceApi', () => ({
  useExercisePage: mocks.page,
  isUnauthorized: (error: unknown) => (error as { status?: number } | null)?.status === 401,
}))
vi.mock('../account/useCurrentAccount', () => ({ useCurrentAccount: () => ({ isTeacher: true, isAuthenticated: true }) }))
vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  mocks.page.mockImplementation((_filter: string, page: number, pageSize: number) => ({ data: {
    items: [{ id: page, title: `page ${page}`, category: 'Web', difficulty: 'Baby', tags: [], solved: true }],
    total: 75, page, pageSize, tags: ['tag on another page'],
  }, isValidating: false }))
})

afterEach(() => vi.restoreAllMocks())

describe('practice catalog pagination', () => {
  it('offers compact category and difficulty menus while retaining view, filters and links', () => {
    const native = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...native(query),
      matches: query === '(max-width: 960px)',
    }))
    render(<MemoryRouter initialEntries={['/practice?view=list&category=Web&difficultyStars=9&page=2']}><PracticeBrowsePage /></MemoryRouter>)
    const category = screen.getByRole('combobox', { name: '题目分类' })
    const difficulty = screen.getByRole('combobox', { name: '题目难度' })
    expect(category).toHaveTextContent('Web')
    expect(difficulty).toHaveTextContent('自定义')
    expect(screen.queryByRole('group', { name: '题目分类' })).toBeNull()
    expect(screen.getByRole('link', { name: '练习统计' })).toHaveAttribute('href', '/practice/stats')
    fireEvent.click(category)
    fireEvent.click(screen.getByRole('option', { name: 'Crypto' }))
    expect(category).toHaveFocus()
    expect(mocks.page).toHaveBeenLastCalledWith('Categories=Crypto&Difficulties=Expert', 1, 20)
    fireEvent.click(difficulty)
    fireEvent.click(screen.getByRole('option', { name: '挑战' }))
    expect(difficulty).toHaveFocus()
    expect(mocks.page).toHaveBeenLastCalledWith('Categories=Crypto&Difficulties=Medium&Difficulties=Hard', 1, 20)
    expect(screen.getByRole('list')).toHaveAttribute('data-view', 'list')
    fireEvent.click(screen.getByRole('button', { name: '网格' }))
    expect(screen.getByRole('list')).toHaveAttribute('data-view', 'grid')
  })

  it('keeps the latest category, search and view even before navigation commits', () => {
    render(<MemoryRouter initialEntries={['/practice?page=2']}><PracticeBrowsePage /></MemoryRouter>)
    const web = screen.getByRole('button', { name: 'Web' })
    const list = screen.getByRole('button', { name: '列表' })
    const search = screen.getByRole('searchbox', { name: '搜索题目' })
    act(() => {
      fireEvent.click(web)
      fireEvent.change(search, { target: { value: '格式' } })
      fireEvent.click(list)
    })
    expect(mocks.page).toHaveBeenLastCalledWith('Search=%E6%A0%BC%E5%BC%8F&Categories=Web', 1, 20)
    expect(screen.getByRole('list')).toHaveAttribute('data-view', 'list')
  })

  it('sends all filters before paging, uses total count and requests only the next page', async () => {
    render(<MemoryRouter initialEntries={['/practice?page=2&q=search&tag=test&status=solved&category=Web&source=Game']}><PracticeBrowsePage /></MemoryRouter>)
    expect(mocks.page).toHaveBeenLastCalledWith('Search=search&Categories=Web&Tags=test&Solved=true&Sources=Game', 2, 20)
    expect(screen.getByText('2 / 4')).toBeVisible()
    expect(screen.getByText('共 75 道题目')).toBeVisible()
    expect(screen.queryByRole('combobox', { name: '每页题目数' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    await waitFor(() => expect(mocks.page).toHaveBeenLastCalledWith(expect.any(String), 3, 20))
    expect(screen.queryByText('page 2')).not.toBeInTheDocument()
    expect(screen.getByText('page 3')).toBeVisible()
  })

  it('sends both backend difficulties for the selected level and resets pagination', async () => {
    render(<MemoryRouter initialEntries={['/practice?page=2&pageSize=50']}><PracticeBrowsePage /></MemoryRouter>)
    fireEvent.change(screen.getByRole('slider', { name: '题目难度', hidden: true }), { target: { value: '3' } })
    await waitFor(() => expect(mocks.page).toHaveBeenLastCalledWith('Difficulties=Medium&Difficulties=Hard', 1, 50))
  })

  it('omits pagination for a single page of results', () => {
    const original = mocks.page.getMockImplementation()!
    mocks.page.mockImplementation((...args) => {
      const result = original(...args)
      return { ...result, data: { ...result.data, total: 8 } }
    })
    render(<MemoryRouter><PracticeBrowsePage /></MemoryRouter>)
    expect(screen.queryByRole('navigation', { name: '题库分页' })).not.toBeInTheDocument()
  })

  it('displays the precise backend difficulty opened from the statistics page', () => {
    render(<MemoryRouter initialEntries={['/practice?difficulty=Easy']}><PracticeBrowsePage /></MemoryRouter>)
    expect(screen.getByRole('button', { name: '难度 Easy' })).toBeVisible()
    expect(mocks.page).toHaveBeenLastCalledWith('Difficulties=Easy', 1, 20)
  })

  it('keeps exact difficulty deep links, categories and page when changing view', () => {
    render(<MemoryRouter initialEntries={['/practice?page=2&category=Web&category=IR&difficultyStars=7']}><PracticeBrowsePage /></MemoryRouter>)
    expect(screen.getByRole('button', { name: '难度 自定义' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Web', pressed: true })).toBeVisible()
    expect(screen.getByRole('button', { name: 'IR', pressed: false })).toBeVisible()
    expect(screen.getByRole('group', { name: '题目分类' }).querySelector('svg')).toBeNull()
    expect(screen.getByRole('list')).toHaveAttribute('data-view', 'grid')
    fireEvent.click(screen.getByRole('button', { name: '列表' }))
    expect(screen.getByRole('list')).toHaveAttribute('data-view', 'list')
    expect(mocks.page).toHaveBeenLastCalledWith('Categories=Web&Difficulties=Hard', 2, 20)
    fireEvent.click(screen.getByRole('button', { name: 'IR' }))
    expect(screen.getByRole('button', { name: 'IR', pressed: true })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Web', pressed: false })).toBeVisible()
    expect(mocks.page).toHaveBeenLastCalledWith('Categories=IR&Difficulties=Hard', 1, 20)
  })

  it('asks guests to sign in instead of reporting a broken catalog', () => {
    mocks.page.mockReturnValue({ data: undefined, error: Object.assign(new Error('请先登录。'), { status: 401 }), isValidating: false })
    render(<MemoryRouter initialEntries={['/practice?category=Web']}><PracticeBrowsePage /></MemoryRouter>)
    expect(screen.getByText('登录后查看题库')).toBeVisible()
    expect(screen.queryByText('题库加载失败')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '登录' })).toHaveAttribute('href', '/account/login?returnUrl=%2Fpractice%3Fcategory%3DWeb')
    expect(screen.queryByRole('searchbox', { name: '搜索题目' })).not.toBeInTheDocument()
  })

  it('keeps the outage message for other failures', () => {
    mocks.page.mockReturnValue({ data: undefined, error: Object.assign(new Error('boom'), { status: 503 }), isValidating: false })
    render(<MemoryRouter><PracticeBrowsePage /></MemoryRouter>)
    expect(screen.getByText('题库加载失败')).toBeVisible()
    expect(screen.queryByText(/共 .* 道题目/)).not.toBeInTheDocument()
  })

  it('shows stamped subjects, visible knowledge tags, difficulty and split statistics on the cards', () => {
    mocks.page.mockReturnValue({ data: {
      items: [
        { id: 1, title: '编码手记', category: 'Crypto', difficulty: 'Easy', tags: ['training:17', '编码', '字节序', '校验', '多余标签'], solved: true, acceptedCount: 3, submissionCount: 12 },
        { id: 2, title: '档案盒', category: 'Misc', difficulty: 'Expert', type: 'DynamicContainer', tags: [' training:9 ', '日志'], solved: false, acceptedCount: 0, submissionCount: 0 },
        { id: 3, title: '旧题', category: null, difficulty: null, tags: null, acceptedCount: 0, submissionCount: 5 },
      ],
      total: 3, page: 1, pageSize: 20, tags: [],
    } })
    render(<MemoryRouter><PracticeBrowsePage /></MemoryRouter>)
    const solved = screen.getByRole('link', { name: /编码手记/ })
    const open = screen.getByRole('link', { name: /档案盒/ })
    const old = screen.getByRole('link', { name: /旧题/ })
    expect(solved).toHaveAttribute('href', '/practice/challenge/1')
    expect(solved.querySelector('[data-line-spot="crypto"]')?.closest('[data-palette]')).toHaveAttribute('data-palette', 'peach')
    expect(open.querySelector('[data-line-spot="misc"]')?.closest('[data-palette]')).toHaveAttribute('data-palette', 'sand')
    expect(within(solved).getByText('进阶')).toHaveAttribute('data-tone', 'sand')
    expect(within(open).getByText('专家')).toHaveAttribute('data-tone', 'amber')
    expect(within(solved).getByText('已完成')).toBeVisible()
    expect(within(open).queryByText('已完成')).not.toBeInTheDocument()
    expect(within(solved).getAllByRole('listitem').map((tag) => tag.textContent)).toEqual(['编码', '字节序', '校验'])
    expect(within(open).getAllByRole('listitem').map((tag) => tag.textContent)).toEqual(['日志', '动态环境'])
    expect(within(old).queryByRole('list', { name: '知识点' })).not.toBeInTheDocument()
    expect(within(solved).getByText('3 人解出')).toBeVisible()
    expect(within(solved).getByText('通过率 25%')).toBeVisible()
    expect(within(open).getByText('暂无人解出')).toBeVisible()
    expect(within(open).queryByText(/通过率/)).not.toBeInTheDocument()
    expect(within(old).getByText('通过率 0%')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '列表' }))
    const row = screen.getByRole('link', { name: /编码手记/ })
    expect(row.querySelector('[data-line-spot="crypto"]')).toHaveAttribute('aria-hidden', 'true')
    expect(within(row).getByText('Crypto · 进阶')).toBeVisible()
    expect(within(row).getByText('3 人解出 · 通过率 25%')).toBeVisible()
    expect(within(row).getByText('已完成')).toBeVisible()
  })
})
