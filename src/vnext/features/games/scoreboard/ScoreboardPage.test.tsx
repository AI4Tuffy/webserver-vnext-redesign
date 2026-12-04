import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import {
  ChallengeCategory,
  SubmissionType,
  type ChallengeInfo,
  type ChallengeItem,
  type ScoreboardItem,
  type ScoreboardModel,
} from '@Api'
import { ScoreboardReport } from './ScoreboardPage'
import { scoreAt, scoreSeries } from './scoreboardData'

const start = Date.UTC(2026, 5, 1, 8)
const flag = (
  id: number,
  flagId: number,
  score: number,
  offset: number,
  type = SubmissionType.Normal
): ChallengeItem => ({
  id,
  flagId,
  score,
  time: start + offset * 60_000,
  type,
})
const team = (id: number, rank: number, name: string, solvedChallenges: ChallengeItem[] = []): ScoreboardItem => {
  const score = solvedChallenges.reduce((sum, f) => sum + (f.type === SubmissionType.Unaccepted ? 0 : f.score), 0)
  return {
    id,
    rank,
    name,
    score,
    ctfScore: score,
    awdScore: 0,
    pentestScore: 0,
    divisionId: id,
    divisionRank: 1,
    lastSubmissionTime: solvedChallenges.at(-1)?.time ?? 0,
    solvedCount: solvedChallenges.length,
    solvedChallenges,
  }
}
const leaders = team(1, 1, '纸面研究社', [
  flag(2, 21, 25, 2),
  flag(1, 11, 100, 3, SubmissionType.FirstBlood),
  flag(2, 22, 25, 4),
])
const own = team(2, 2, '墨线工作台', [flag(1, 11, 80, 5, SubmissionType.SecondBlood), flag(2, 21, 25, 6)])
const challenge = (id: number, title: string, totalFlags: number): ChallengeInfo => ({
  id,
  title,
  category: ChallengeCategory.Misc,
  score: 100,
  totalFlags,
  solved: 2,
  bloods: [],
  disableBloodBonus: false,
})
const board: ScoreboardModel = {
  items: [own, leaders],
  challengeCount: 2,
  updateTimeUtc: start + 360000,
  bloodBonus: 0,
  timelines: [],
  challenges: { Misc: [challenge(1, '第一枚书签', 1), challenge(2, '双页笔记', 2)] },
  divisions: [
    { id: 1, name: '公开' },
    { id: 2, name: '校内' },
  ] as ScoreboardModel['divisions'],
}

function show(data = board) {
  return render(
    <MemoryRouter>
      <ScoreboardReport board={data} start={start} myTeamId={own.id} ongoing />
    </MemoryRouter>
  )
}

describe('赛中战报', () => {
  it('uses official cumulative totals, coalesces same-time updates and preserves deductions', () => {
    const times = [
      { time: start + 2, score: 190 },
      { time: start + 2, score: 180 },
      { time: start + 1, score: 200 },
    ]
    const series = scoreSeries(
      [leaders],
      [
        { divisionId: 1, teams: [{ ...leaders, items: [{ time: start + 1, score: 999 }] }] },
        { divisionId: 0, teams: [{ ...leaders, items: times }] },
      ]
    )
    expect(series[0].points).toEqual([
      { time: start + 1, score: 200 },
      { time: start + 2, score: 180 },
    ])
    expect(scoreAt(series[0].points, start)).toBe(0)
    expect(scoreAt(series[0].points, start + 3)).toBe(180)
  })

  it('falls back to sorted accepted flags per missing team and limits the chart to ten ranked teams', () => {
    const row = team(20, 1, '首位', [
      flag(1, 12, 20, 2),
      flag(1, 11, 10, 1),
      flag(1, 13, 90, 1, SubmissionType.Unaccepted),
    ])
    const teams = [team(11, 0, '未排名'), row, ...Array.from({ length: 10 }, (_, i) => team(i + 21, i + 2, '队' + i))]
    const curves = scoreSeries(teams, [{ divisionId: 0, teams: [{ ...row, items: [] }] }])
    expect(curves).toHaveLength(10)
    expect(curves.map(({ team }) => team.id)).not.toContain(11)
    expect(curves[0].points.map(({ score }) => score)).toEqual([10, 30])
  })

  it('renders one ranking matrix, full and partial solves, the gap to the next team, and keyboard-readable scores', () => {
    show()
    const summary = screen.getByRole('region', { name: '赛况概览' })
    expect(summary).toHaveTextContent('距前一名差 45 分')
    expect(screen.getAllByRole('table')).toHaveLength(1)
    const row = screen.getByRole('row', { name: /墨线工作台/ })
    expect(within(row).getByRole('img', { name: /第一枚书签 · 二血/ })).toHaveAttribute(
      'title',
      expect.stringContaining('06')
    )
    expect(within(row).getByRole('img', { name: /双页笔记 · 已解 1\/2 个分项/ })).toBeVisible()
    expect(within(row).getAllByRole('cell')[3]).toHaveTextContent('1')
    const slider = screen.getByRole('slider', { name: '查看各时点队伍得分' })
    fireEvent.keyDown(slider, { key: 'Home' })
    expect(slider).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByRole('tooltip')).toHaveTextContent('时点得分')
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('墨线工作台 0 分'))
    fireEvent.keyDown(slider, { key: 'End' })
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringContaining('墨线工作台 105 分'))
  })

  it('keeps overall standings in the report while filtering the table by team and division', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: '校内' }))
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(2)
    expect(within(table).getAllByRole('cell')[0]).toHaveTextContent('01')
    expect(screen.getByRole('region', { name: '赛况概览' })).toHaveTextContent('#2')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '不存在' } })
    expect(screen.getByText('没有符合条件的战队')).toBeVisible()
    expect(screen.getByRole('slider')).toBeVisible()
  })

  it('renders an honest empty state when neither timelines nor scored solves exist', () => {
    show({ ...board, items: [team(1, 1, '未得分')] })
    expect(screen.getByText('尚无得分时间记录。')).toBeVisible()
    expect(screen.queryByRole('slider')).toBeNull()
    expect(screen.queryByText('本队')).toBeNull()
  })
})
