import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TrainingCourseStatus } from '@Api'
import { TrainingPage } from './TrainingPage'

const hooks = vi.hoisted(() => ({
  courses: vi.fn(),
  overview: vi.fn(),
  account: vi.fn(),
  checkIn: vi.fn(),
}))
vi.mock('../api/trainingLearnerApi', () => ({
  useTrainingCourses: hooks.courses,
  useTrainingOverview: hooks.overview,
  trainingLearnerApi: { checkIn: hooks.checkIn },
}))
vi.mock('../../account/useCurrentAccount', () => ({ useCurrentAccount: hooks.account }))
vi.mock('../../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: () => undefined }))

function TestHistory() {
  const { search } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <output aria-label="目录查询参数">{search}</output>
      <button onClick={() => navigate(-1)}>后退</button>
      <button onClick={() => navigate(1)}>前进</button>
    </>
  )
}

function catalog(isTeacher = false) {
  hooks.account.mockReturnValue({ isTeacher })
  hooks.courses.mockReturnValue({
    data: [
      {
        id: 1,
        title: '数字信号',
        status: TrainingCourseStatus.Published,
        canLearn: true,
        lastStudiedAt: 2,
        chapterCount: 4,
        completedChapterCount: 1,
        tags: ['基础'],
      },
      { id: 2, title: '历史手稿', status: TrainingCourseStatus.Published, updatedAt: 100, tags: ['档案'] },
    ],
  })
  hooks.overview.mockReturnValue({ data: { activity: [], checkedInToday: true } })
  return render(
    <MemoryRouter>
      <TrainingPage />
      <TestHistory />
    </MemoryRouter>
  )
}
afterEach(() => vi.useRealTimers())

describe('培训目录', () => {
  it('优先呈现最近学习的课程，空闲时不轮换或安装轮播时钟', () => {
    vi.useFakeTimers()
    const timer = vi.spyOn(window, 'setInterval')
    try {
      catalog()
      const feature = within(screen.getByRole('region', { name: '继续学习' }))
      expect(feature.getByRole('heading', { name: '数字信号' })).toBeVisible()
      act(() => {
        vi.advanceTimersByTime(26_000)
      })
      expect(feature.getByRole('link')).toHaveAttribute('href', '/training/courses/1')
      expect(timer).not.toHaveBeenCalled()
      expect(screen.queryByRole('link', { name: '新建课程' })).toBeNull()
    } finally {
      timer.mockRestore()
    }
  })
  it('教师有创建入口，范围、标签和关键词可以组合筛选', () => {
    catalog(true)
    expect(screen.getByRole('link', { name: '新建课程' })).toHaveAttribute('href', '/training/courses/new')
    expect(screen.getByRole('button', { name: '今日已签到' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '可报名' }))
    fireEvent.click(screen.getByRole('button', { name: '档案' }))
    expect(screen.getByText('1 门课程')).toBeVisible()
    fireEvent.change(screen.getByRole('searchbox', { name: '搜索课程' }), { target: { value: '无匹配' } })
    expect(screen.getByText('没有符合条件的课程')).toBeVisible()
  })
  it('快速连续筛选保留全部参数，后退或前进后从恢复的地址继续筛选', () => {
    catalog()
    const scope = screen.getByRole('button', { name: '可报名' })
    const tag = screen.getByRole('button', { name: '档案' })
    const search = screen.getByRole('searchbox', { name: '搜索课程' })
    const readParams = () =>
      Object.fromEntries(new URLSearchParams(screen.getByLabelText('目录查询参数').textContent ?? ''))
    act(() => {
      fireEvent.click(scope)
      fireEvent.click(tag)
      fireEvent.change(search, { target: { value: '手稿' } })
    })
    expect(readParams()).toEqual({ scope: 'available', tag: '档案', q: '手稿' })
    fireEvent.click(screen.getByRole('button', { name: '后退' }))
    expect(readParams()).toEqual({ scope: 'available' })
    fireEvent.click(screen.getByRole('button', { name: '前进' }))
    expect(readParams()).toEqual({ scope: 'available', tag: '档案', q: '手稿' })
    fireEvent.click(screen.getByRole('button', { name: '后退' }))
    fireEvent.change(search, { target: { value: '信号' } })
    expect(readParams()).toEqual({ scope: 'available', q: '信号' })
    act(() => {
      fireEvent.click(tag)
      fireEvent.click(tag)
    })
    expect(readParams()).toEqual({ scope: 'available', q: '信号' })
  })
})
