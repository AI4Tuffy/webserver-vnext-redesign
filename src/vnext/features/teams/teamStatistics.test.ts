import { describe, expect, it } from 'vitest'
import { SubmissionType, type ScoreboardModel } from '@Api'
import type { UserProfileOverview } from '../profile/api/userProfileApi'
import { combineMemberOverviews, teamMatch } from './teamStatistics'

function overview(id: string, solved: number, radarValue: number, day: string): UserProfileOverview {
  return {
    metrics: { solved },
    dimensions: [{ id, solved, radarValue }],
    trend: [{ date: day, delta: solved, cumulativeSolved: solved }],
  } as UserProfileOverview
}
const game = { id: 8, title: '春季记录赛', start: 1000, end: 2000 }

describe('公开战力与赛绩', () => {
  it('按日期合并增量填平缺日，为每个方向独立取最高值并保留个人专长', () => {
    const a = overview('web', 4, 70, '2025-03-01')
    const b = overview('crypto', 6, 90, '2025-03-01')
    b.dimensions.push({ ...a.dimensions[0], solved: 2, radarValue: 25 })
    b.trend.push({ date: '2025-03-03', cumulativeSolved: 8, delta: 2 })
    b.metrics.solved = 8
    const result = combineMemberOverviews(
      new Map([
        ['a', a],
        ['b', b],
      ])
    )
    expect(result.dimensions).toHaveLength(8)
    expect(result.dimensions[0]).toMatchObject({ id: 'web', solved: 6, radarValue: 70 })
    expect(result.members.b).toEqual({ directions: ['Crypto', 'Web'], solvedCount: 8 })
    expect(result.trend.map((p) => [p.date, p.delta, p.cumulativeSolved])).toEqual([
      ['2025-03-01', 10, 10],
      ['2025-03-02', 0, 10],
      ['2025-03-03', 2, 12],
    ])
    expect(combineMemberOverviews(new Map()).trend).toEqual([])
  })
  it('按队伍 ID 匹配，按不同题目计数，优先使用榜单一血并保留普通题目', () => {
    const board = {
      items: [
        { id: 37, name: '同名队', rank: 7, solvedChallenges: [] },
        {
          id: 92,
          name: '同名队',
          score: 400,
          rank: 2,
          divisionId: 0,
          solvedCount: 5,
          solvedChallenges: [
            { id: 5, type: SubmissionType.Unaccepted },
            { id: 8, type: SubmissionType.Normal },
            { id: 8, type: SubmissionType.FirstBlood },
            { id: 9, type: SubmissionType.FirstBlood },
            { id: 10, type: SubmissionType.FirstBlood },
          ],
        },
      ],
      divisions: [{ id: 0, name: '公开组' }],
      challenges: {
        Web: [
          { id: 8, bloods: [{ id: 92 }] },
          { id: 9, bloods: [{ id: 37 }] },
        ],
        Crypto: [{ id: 10, bloods: [] }],
      },
    } as unknown as ScoreboardModel
    expect(teamMatch(game, board, 92)).toMatchObject({
      rank: 2,
      score: 400,
      division: '公开组',
      solved: 3,
      firsts: 2,
      categories: [
        ['Web', 2],
        ['Crypto', 1],
      ],
    })
    expect(teamMatch(game, board, 91)).toBeNull()
  })
})
