import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrainingCourseProgressStatus, TheoryAnswerSheetStatus, type TrainingCourseChapterModel } from '@Api'
import { readPosition } from '../readingPosition'
import { TrainingChapterPage } from './TrainingChapterPage'

const io = vi.hoisted(() => ({
  chapters: [] as TrainingCourseChapterModel[],
  account: vi.fn(),
  canLearn: true,
  complete: vi.fn(),
  refresh: vi.fn(),
}))
vi.mock('../../account/useCurrentAccount', () => ({ useCurrentAccount: io.account }))
vi.mock('./trainingChapterApi', () => ({
  trainingChapterApi: { complete: io.complete },
  useRefreshTrainingProgress: () => io.refresh,
  useTrainingCourse: () => ({
    data: { id: 1, canLearn: io.canLearn, title: '观察簿', chapters: io.chapters },
    mutate: io.refresh,
  }),
  useTrainingChapter: (_course: number, id: number) => ({
    data: io.chapters.find((ch) => ch.id === id && ch.isPublished),
    error: io.chapters.some((ch) => ch.id === id && ch.isPublished) ? undefined : new Error('无权限'),
    mutate: io.refresh,
  }),
}))
vi.mock('../../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: () => undefined }))
vi.mock('./TrainingLabCard', () => ({
  TrainingLabCard: ({ challenge }: { challenge: { title?: string } }) => <h3>{challenge.title}</h3>,
}))

function open(id = 9) {
  return render(
    <MemoryRouter initialEntries={[`/training/courses/1/chapters/${id}`]}>
      <Routes>
        <Route path="/training/courses/:courseId/chapters/:chapterId" element={<TrainingChapterPage />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  window.localStorage.clear()
  io.account.mockReturnValue({ user: { userId: 'reader-a' } })
  io.canLearn = true
  io.complete.mockReset()
  io.refresh.mockReset()
  io.chapters = [
    { id: 8, order: 1, isPublished: true, title: '准备材料', progressStatus: TrainingCourseProgressStatus.Completed },
    {
      id: 9,
      order: 2,
      isPublished: true,
      title: '核对记录',
      content: '## 阅读回执\n\n核对原始记录。\n\n### 注意时间',
      completionPolicy: { requireContentRead: true },
    },
    { id: 10, order: 3, isPublished: true, title: '交换笔记', content: '另一章内容。' },
    { id: 11, order: 4, isPublished: false, title: '未发布材料' },
  ]
})
afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
  vi.restoreAllMocks()
})

describe('章节讲义', () => {
  it('成功读取后只为当前可学习账户记录未完成讲义', () => {
    const first = open()
    expect(readPosition('reader-a', 1)?.chapterId).toBe(9)
    expect(readPosition('reader-b', 1)).toBeNull()
    first.unmount()
    const done = open(8)
    expect(readPosition('reader-a', 1)?.chapterId).toBe(9)
    done.unmount()
    io.canLearn = false
    const preview = open(10)
    expect(readPosition('reader-a', 1)?.chapterId).toBe(9)
    preview.unmount()
    io.canLearn = true
    io.account.mockReturnValue({ user: undefined })
    open(10)
    expect(readPosition('reader-a', 1)?.chapterId).toBe(9)
  })
  it('阅读流按正文、实验、测验、完成与翻页排序，显示具体未达条件', () => {
    Object.assign(io.chapters[1], {
      challenges: [{ exerciseChallengeId: 7, isRequired: true, title: '练习记录', solved: false }],
      theoryPaper: {
        isPublished: true,
        totalScore: 10,
        questionCount: 3,
        status: TheoryAnswerSheetStatus.Submitted,
        score: 4,
      },
      completionPolicy: { requireAllRequiredChallenges: true, theoryPassRate: 60 },
    })
    open()
    const flow = [
      screen.getByRole('article', { name: '章节正文' }),
      screen.getByRole('region', { name: '章节实验' }),
      screen.getByRole('region', { name: '课后测验' }),
      screen.getByRole('region', { name: '章节完成' }),
      screen.getByRole('navigation', { name: '前后章节' }),
    ]
    flow
      .slice(1)
      .forEach((element, i) =>
        expect(flow[i].compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      )
    expect(screen.getByRole('button', { name: '完成本章' })).toBeDisabled()
    expect(screen.getByRole('link', { name: '查看答卷' })).toHaveAttribute(
      'href',
      '/training/courses/1/chapters/9/theory'
    )
    expect(screen.getByText('完成 1 项实验')).toHaveAttribute('href', '#chapter-labs')
    expect(screen.queryByText(/阅读进度|未发布材料/)).toBeNull()
  })

  it('纯讲义没有空实验区，可确认阅读，再从移动目录切章聚焦新标题', async () => {
    open()
    expect(screen.queryByRole('region', { name: '章节实验' })).toBeNull()
    expect(screen.queryByRole('region', { name: '课后测验' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '确认阅读并完成本章' }))
    await waitFor(() => expect(io.complete).toHaveBeenCalledWith(1, 9))
    fireEvent.click(screen.getByRole('button', { name: '章节目录' }))
    const drawer = screen.getByRole('dialog', { name: '章节目录' })
    expect(within(drawer).getByRole('link', { name: /核对记录/ })).toHaveAttribute('aria-current', 'page')
    expect(within(drawer).getByRole('img', { name: '已完成' })).toBeVisible()
    fireEvent.click(within(drawer).getByRole('link', { name: /交换笔记/ }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: '交换笔记' })).toHaveFocus()
    expect(screen.getByRole('link', { name: '返回课程大纲' })).toHaveAttribute('href', '/training/courses/1')
    expect(screen.queryByText('章节已经完成，课程进度已刷新。')).toBeNull()
  })

  it.each([false, true])('取消移动目录还焦给触发器，返回课程链接直达教材（reduce=%s）', async (reduce) => {
    const nativeMedia = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
      ...nativeMedia(query), matches: query.includes('reduced-motion') && reduce,
    }))
    open()
    const trigger = screen.getByRole('button', { name: '章节目录' })
    trigger.focus()
    fireEvent.click(trigger)
    within(screen.getByRole('dialog')).getByRole('button', { name: '关闭' }).focus()
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(screen.getByRole('link', { name: '返回《观察簿》' })).toHaveAttribute('href', '/training/courses/1')
  })

  it('切章沿用同一全课目录；仅当前章背景移到新的链接，正文独立挂载', () => {
    open()
    const chapters = screen.getByRole('navigation', { name: '课程章节' })
    const oldBody = screen.getByRole('article', { name: '章节正文' })
    const current = within(chapters).getByRole('link', { name: /核对记录/ })
    const next = within(chapters).getByRole('link', { name: /交换笔记/ })
    expect(current.querySelector('[aria-hidden]')).toBeInTheDocument()
    fireEvent.click(next)
    expect(screen.getByRole('navigation', { name: '课程章节' })).toBe(chapters)
    expect(within(chapters).getByRole('link', { name: /交换笔记/ })).toBe(next)
    expect(next).toHaveAttribute('aria-current', 'page')
    expect(next.querySelector('[aria-hidden]')).toBeInTheDocument()
    expect(current.querySelector('[aria-hidden]')).toBeNull()
    expect(screen.getByRole('article', { name: '章节正文' })).not.toBe(oldBody)
    expect(screen.queryByRole('navigation', { name: '本章小节' })).toBeNull()
  })

  it.each([
    [false, 'smooth'],
    [true, 'instant'],
  ])('目录跟随小节进入视口、点击后按减动效偏好滚动并聚焦（reduce=%s）', async (reduce, behavior) => {
    let sync: () => void = () => {}
    const observe = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: () => void) {
          sync = callback
        }
        observe = observe
        disconnect() {}
      }
    )
    const nativeMedia = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...nativeMedia(query),
      matches: query.includes('reduced-motion') && reduce === true,
    }))
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })
    open()
    const outline = screen.getByRole('navigation', { name: '本章小节' })
    const first = within(outline).getByRole('link', { name: '阅读回执' })
    const second = within(outline).getByRole('link', { name: '注意时间' })
    const heading = screen.getByRole('heading', { name: '注意时间' })
    let top = 400
    vi.spyOn(heading, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, top, 200, 25))
    expect(observe).toHaveBeenCalledWith(heading)
    act(sync)
    expect(first).toHaveAttribute('aria-current', 'location')
    top = 5
    act(sync)
    expect(second).toHaveAttribute('aria-current', 'location')
    fireEvent.click(first)
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior }))
    expect(screen.getByRole('heading', { name: '阅读回执' })).toHaveFocus()
    expect(first).toHaveAttribute('aria-current', 'location')
    fireEvent.wheel(window)
    act(sync)
    expect(second).toHaveAttribute('aria-current', 'location')
  })

  it('未获得章节权限时保留真实错误，不显示正文和学习动作', () => {
    open(11)
    expect(screen.getByText('无法打开章节')).toBeVisible()
    expect(screen.queryByRole('button', { name: /完成本章/ })).toBeNull()
  })
})
