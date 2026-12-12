import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { PracticeStatsPage } from './PracticeStatsPage'

vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))
vi.mock('./api/practiceApi', () => ({
  useExercises: () => ({
    data: [
      { category: 'Web', difficulty: 'Easy', solved: true, userSubmissionCount: 1, userAcceptedCount: 1 },
      { category: 'Web', difficulty: null, solved: false, userSubmissionCount: 2, userAcceptedCount: 0 },
      { category: null, difficulty: null, solved: false, userSubmissionCount: 0, userAcceptedCount: 0 },
    ],
  }),
}))

it('按真实分类和原始难度回到题库，缺省标签不生成无效链接', () => {
  render(<MemoryRouter><PracticeStatsPage /></MemoryRouter>)
  expect(screen.getByRole('link', { name: '查看 Web 题目，已完成 1 / 2' })).toHaveAttribute('href', '/practice?category=Web')
  expect(screen.getByRole('link', { name: '查看 Easy 题目，已完成 1 / 1' })).toHaveAttribute('href', '/practice?difficulty=Easy')
  expect(screen.getByRole('progressbar', { name: '未分类' })).toBeVisible()
  expect(screen.queryByRole('link', { name: /未分类|未标注/ })).toBeNull()
})
