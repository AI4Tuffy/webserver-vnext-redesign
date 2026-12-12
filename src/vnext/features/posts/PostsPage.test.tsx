import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PostDetailPage } from './PostDetailPage'
import { PostsPage } from './PostsPage'

const hooks = vi.hoisted(() => ({ usePosts: vi.fn(), usePost: vi.fn() }))
vi.mock('./postsApi', () => hooks)
vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: () => undefined }))

const sample = Array.from({ length: 13 }, (_, i) => ({
  id: String(i),
  title: `公告 ${i}`,
  time: i,
  isPinned: i === 2,
  summary: '测试摘要',
  tags: i < 3 ? ['秋季'] : [],
}))

function catalog(entry = '/posts') {
  return (
    <MemoryRouter initialEntries={[entry]}>
      <PostsPage />
    </MemoryRouter>
  )
}

function detail(entry = '/posts/0') {
  return (
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/posts/:postId" element={<PostDetailPage />} />
      </Routes>
    </MemoryRouter>
  )
}

afterEach(() => vi.restoreAllMocks())

describe('公告目录与正文', () => {
  it('仅在未筛选的第一页突出最新置顶公告，其他置顶公告照常显示一次', () => {
    const entries = sample.map((post) => post.id === '5' ? { ...post, isPinned: true } : post)
    hooks.usePosts.mockReturnValue({ data: entries })
    render(catalog())
    const directory = screen.getByRole('list', { name: '公告目录' })
    const articles = within(directory).getAllByRole('link')
    expect(articles.slice(0, 2).map((row) => row.getAttribute('href'))).toEqual(['/posts/5', '/posts/2'])
    expect(directory.querySelectorAll('[data-featured]')).toHaveLength(1)
    expect(articles[0].querySelector('[data-featured]')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '只看置顶' }))
    expect(directory.querySelector('[data-featured]')).toBeNull()
    expect(within(directory).getAllByRole('link')).toHaveLength(2)
  })

  it('短公告没有空目录或标签，仍能查到作者和发布时间', () => {
    hooks.usePost.mockReturnValue({ data: { ...sample[0], content: '正文', authorName: '  ', tags: null } })
    const { container } = render(detail())
    expect(screen.queryByText('本文目录')).toBeNull()
    expect(screen.queryByText('标签')).toBeNull()
    expect(screen.getByText('平台管理员')).toBeVisible()
    expect(container.querySelector('time')).toHaveAttribute('datetime', new Date(0).toISOString())
  })

  it('异步正文载入后聚焦书签小节，目录保留查询参数并跟随当前小节', async () => {
    const scroll = vi.fn()
    const entry = '/posts/0?from=archive#' + encodeURIComponent('开场')
    hooks.usePost.mockReturnValue({ data: undefined })
    const view = render(detail(entry))
    hooks.usePost.mockReturnValue({ data: { ...sample[0], content: '## 开场\n\n## 备注' } })
    view.rerender(detail(entry))
    for (const name of ['开场', '备注']) {
      Object.defineProperty(screen.getByRole('heading', { name }), 'scrollIntoView', { value: scroll })
    }
    await waitFor(() => expect(screen.getByRole('heading', { name: '开场' })).toHaveFocus())
    fireEvent.click(screen.getByText('本文目录'))
    const target = screen.getByRole('link', { name: '备注' })
    expect(target).toHaveAttribute('href', '/posts/0?from=archive#备注')
    fireEvent.click(target)
    await waitFor(() => expect(screen.getByRole('heading', { name: '备注' })).toHaveFocus())
    expect(target).toHaveAttribute('aria-current', 'location')
    expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' })
  })

  it('路由尚未提交时取消置顶并立即搜索，保留两次输入', () => {
    hooks.usePosts.mockReturnValue({ data: sample })
    render(catalog('/posts?pinned=1'))
    const pin = screen.getByRole('button', { name: '只看置顶' })
    const search = screen.getByRole('searchbox', { name: '搜索公告' })
    act(() => {
      fireEvent.click(pin)
      fireEvent.change(search, { target: { value: '秋季' } })
    })
    expect(pin).toHaveAttribute('aria-pressed', 'false')
    expect(search).toHaveValue('秋季')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('按标签和置顶状态组合筛选，清空关键词后保留置顶条件', () => {
    hooks.usePosts.mockReturnValue({ data: sample })
    render(catalog())
    const search = screen.getByRole('searchbox', { name: '搜索公告' })
    expect(screen.getByRole('heading', { level: 1, name: '平台公告' }).closest('header')).toBeNull()
    expect(search.closest('section')).toContainElement(screen.getByText('共 13 条公告'))
    fireEvent.change(search, { target: { value: ' 秋季 ' } })
    expect(search).toHaveValue(' 秋季 ')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    const pinned = screen.getByRole('button', { name: '只看置顶' })
    fireEvent.click(pinned)
    expect(pinned).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: /公告 2/ })).toHaveAttribute('href', '/posts/2')
    fireEvent.click(screen.getByRole('button', { name: '清空搜索公告' }))
    expect(screen.getByText('匹配 1 条 · 共 13 条公告')).toBeVisible()
  })

  it('异步加载保留书签中的页码，翻页尊重减动效设置', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      media: query,
      matches: true,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false,
    }))
    hooks.usePosts.mockReturnValue({ data: undefined })
    const view = render(catalog('/posts?page=2'))
    expect(screen.getByText('公告加载中')).toBeVisible()
    hooks.usePosts.mockReturnValue({ data: sample })
    view.rerender(catalog('/posts?page=2'))
    expect(screen.getByRole('button', { name: '下一页' })).toBeDisabled()
    expect(screen.getByRole('link', { name: /公告 0/ })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '上一页' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(12)
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  })

  it('目录锚点来自净化后的真实标题，并处理重复标题、行内格式和代码围栏', () => {
    const content = [
      '## **开场**',
      '### 开场',
      '### 开场-2',
      '```text',
      '## 不是标题',
      '```',
      '## [备注](/posts)',
    ].join('\n\n')
    hooks.usePost.mockReturnValue({ data: { ...sample[0], content } })
    render(detail())
    fireEvent.click(screen.getByText('本文目录'))
    const nav = within(screen.getByRole('navigation', { name: '本文目录' }))
    const targets = nav.getAllByRole('link').map((link) => link.getAttribute('href')?.split('#').at(-1))
    const headings = within(screen.getByRole('article')).getAllByRole('heading')
    expect(targets).toEqual(['开场', '开场-2', '开场-2-2', '备注'])
    expect(headings.map((heading) => heading.id)).toEqual(targets)
    expect(nav.queryByText('不是标题')).toBeNull()
  })
})
