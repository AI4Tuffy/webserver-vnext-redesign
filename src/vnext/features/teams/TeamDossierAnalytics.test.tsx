import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import type { UserProfileOverview } from '../profile/api/userProfileApi'
import { TeamDossierAnalytics } from './TeamDossierAnalytics'
import { combineMemberOverviews } from './teamStatistics'

it('在雷达与年度曲线上以方向键查看真实读数，空赛绩链接到赛事中心', () => {
  const overview = {
    metrics: { solved: 5 },
    dimensions: [{ id: 'web', solved: 5, radarValue: 80 }],
    trend: [
      { date: '2025-09-01', delta: 2, cumulativeSolved: 2 },
      { date: '2025-09-02', delta: 3, cumulativeSolved: 5 },
    ],
  } as UserProfileOverview
  const data = { ...combineMemberOverviews(new Map([['first', overview]])), available: 1, unavailable: 0 }
  render(
    <MemoryRouter>
      <TeamDossierAnalytics
        analytics={{
          roster: { key: 'first', data },
          history: { key: '14', data: { matches: [], unavailable: 0 } },
          members: data.members,
          matchCount: 0,
          solvedCount: 0,
          retry: vi.fn(),
        }}
      />
    </MemoryRouter>
  )
  const radar = screen.getByRole('img', { name: /团队能力雷达/ })
  expect(radar.querySelectorAll('line')).toHaveLength(8)
  expect(screen.getByText(/Web 安全 · 成员合计解出 5 题/)).toBeInTheDocument()
  fireEvent.keyDown(radar, { key: 'ArrowRight' })
  expect(screen.getByText(/二进制利用 · 成员合计解出 0 题/)).toBeInTheDocument()
  const trend = screen.getByRole('img', { name: /成员累计解题趋势/ })
  const reading = screen.getByText('当日新增 3')
  fireEvent.keyDown(trend, { key: 'ArrowLeft' })
  expect(reading).toHaveTextContent('当日新增 2')
  expect(screen.getByRole('link', { name: /前往赛事中心报名首战/ })).toHaveAttribute('href', '/games')
})
