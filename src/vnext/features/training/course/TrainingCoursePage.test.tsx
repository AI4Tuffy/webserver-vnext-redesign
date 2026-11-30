import { fireEvent, render, screen, within } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { TrainingCoursePage } from './TrainingCoursePage'

vi.mock('../../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: () => undefined }))
vi.mock('../api/trainingLearnerApi', () => ({
  useTrainingCourseDetail: (id: number) => ({
    data: {
      id,
      title: `课程 ${id}`,
      canLearn: id === 3,
      resources: [{ id: 1, title: '阅读材料', type: 'Link', externalUrl: 'https://example.invalid/reading' }],
      completedChapterCount: 1,
      chapterCount: 2,
      chapters: [
        { id: 11, title: '导读', order: 1, isPublished: true, progressStatus: 'Completed' },
        { id: 12, title: '观察', order: 2, isPublished: true, progressStatus: 'Learning' },
      ],
    },
  }),
  trainingLearnerApi: {},
}))

function course(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Link to="/training/courses/2">另一门课程</Link>
      <Routes>
        <Route path="/training/courses/:courseId" element={<TrainingCoursePage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('课程权限与学习入口', () => {
  it('访客只见公开摘要，隐藏报名后开放的外链及管理入口', () => {
    course('/training/courses/1?tab=resources')
    expect(screen.getByText('阅读材料')).toBeVisible()
    expect(screen.queryByText('https://example.invalid/reading')).toBeNull()
    expect(screen.queryByRole('link', { name: '打开资源' })).toBeNull()
    expect(within(screen.getByRole('navigation', { name: '课程内容' })).getAllByRole('button')).toHaveLength(2)
  })

  it('切换课程清理上一门课的报名草稿', () => {
    course('/training/courses/1')
    fireEvent.click(screen.getByRole('button', { name: '申请报名' }))
    fireEvent.change(screen.getByRole('textbox', { name: /申请理由/ }), { target: { value: '第一门课程的申请' } })
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    fireEvent.click(screen.getByRole('link', { name: '另一门课程' }))
    fireEvent.click(screen.getByRole('button', { name: '申请报名' }))
    expect(screen.getByRole('textbox', { name: /申请理由/ })).toHaveValue('')
  })

  it('已报名学员直接继续正在学习的章节', () => {
    course('/training/courses/3')
    expect(screen.getByRole('link', { name: '继续学习' })).toHaveAttribute('href', '/training/courses/3/chapters/12')
    expect(within(screen.getByRole('navigation', { name: '课程内容' })).getAllByRole('button')).toHaveLength(4)
  })
})
