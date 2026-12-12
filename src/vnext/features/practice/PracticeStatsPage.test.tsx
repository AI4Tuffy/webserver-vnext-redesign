import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { PracticeStatsPage } from './PracticeStatsPage'

vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))
vi.mock('./api/practiceApi', () => ({
  useExercises: () => ({
    data: [
      { category: 'Web', difficulty: 'Easy', solved: true, userSubmissionCount: 1, userAcceptedCount: 1 },
      { id: 42, title: '读图练习', category: 'Web', difficulty: null, solved: false, userSubmissionCount: 2, userAcceptedCount: 0 },
      { category: null, difficulty: null, solved: false, userSubmissionCount: 0, userAcceptedCount: 0 },
    ],
  }),
}))

it('按真实分类和原始难度回到题库，缺省标签不生成无效链接', () => {
  render(<MemoryRouter><PracticeStatsPage /></MemoryRouter>)
  const category = screen.getByRole('link', { name: 'Web 1 / 2' })
  expect(category).toHaveAttribute('href', '/practice?category=Web')
  expect(category).toHaveAccessibleDescription('查看 Web 题目，已完成 1，尝试中 1，未提交 0')
  const difficulty = screen.getByRole('link', { name: '1 / 1 Easy' })
  expect(difficulty).toHaveAttribute('href', '/practice?difficulty=Easy')
  expect(difficulty).toHaveAccessibleDescription('查看 Easy 题目，已完成 1，尝试中 0，未提交 0')
  expect(screen.getByRole('progressbar', { name: '未分类' })).toBeVisible()
  expect(screen.queryByRole('link', { name: /未分类|未标注/ })).toBeNull()
})

it('区分尝试中和未提交，保留真实未完成题和难度图的入口', () => {
  const { container } = render(<MemoryRouter><PracticeStatsPage /></MemoryRouter>)
  expect(screen.getByText('尝试中 1')).toBeVisible()
  expect(screen.getByText('未提交 1')).toBeVisible()
  expect(screen.getAllByText('33%')).toHaveLength(2)
  expect(screen.getByRole('link', { name: /全部未完成/ })).toHaveAttribute('href', '/practice?status=unsolved')
  expect(screen.getByRole('link', { name: /读图练习/ })).toHaveAttribute('href', '/practice/challenge/42')
  expect(screen.getByRole('progressbar', { name: 'Web' })).toHaveAttribute('aria-valuetext', '已完成 1，尝试中 1，未提交 0')
  expect(container.querySelectorAll('svg[data-axis="y"]')).toHaveLength(2)
  expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
})
