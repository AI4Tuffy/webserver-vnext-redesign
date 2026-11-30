import { SubmissionType, type BasicGameInfoModel, type ScoreboardModel } from '@Api'
import type { UserProfileOverview, UserProfileTrendPoint } from '../profile/api/userProfileApi'
import { skillDimensionRegistry } from '../profile/skillDimensionRegistry'

export interface MemberSpecialties {
  directions: string[]
  solvedCount?: number
}

export function combineMemberOverviews(profiles: ReadonlyMap<string, UserProfileOverview>) {
  const members: Record<string, MemberSpecialties> = {}
  const days = new Map<string, number>()
  const dimensions = skillDimensionRegistry.map(({ id, shortLabel, description }) => ({
    id,
    label: shortLabel,
    description,
    solved: 0,
    radarValue: 0,
  }))
  const axes = new Map(dimensions.map((axis) => [axis.id, axis]))

  for (const [id, overview] of profiles) {
    const strongest = [...overview.dimensions]
      .filter((dimension) => dimension.solved > 0 && axes.has(dimension.id))
      .sort((a, b) => b.solved - a.solved)
    members[id] = {
      directions: strongest.slice(0, 2).map((dimension) => axes.get(dimension.id)!.label),
      solvedCount: overview.metrics.solved,
    }
    for (const dimension of overview.dimensions) {
      const axis = axes.get(dimension.id)
      if (axis) {
        axis.radarValue = Math.max(axis.radarValue, Math.min(100, dimension.radarValue))
        axis.solved += dimension.solved
      }
    }
    for (const point of overview.trend) {
      days.set(point.date, (days.get(point.date) ?? 0) + point.delta)
    }
  }

  const dates = [...days.keys()].sort()
  const trend: UserProfileTrendPoint[] = []
  if (dates.length) {
    let cumulativeSolved = 0
    // Fill gaps so a week without activity takes exactly as much space as a busy week.
    const end = Date.parse(dates[dates.length - 1])
    for (let tick = Date.parse(dates[0]); tick <= end; tick += 86400000) {
      const date = new Date(tick).toISOString().slice(0, 10)
      const delta = days.get(date) ?? 0
      cumulativeSolved += delta
      trend.push({ date, cumulativeSolved, delta })
    }
  }
  return { members, dimensions, trend }
}

export function teamMatch(game: BasicGameInfoModel, board: ScoreboardModel, teamId: number) {
  const item = board.items.find((entry) => entry.id === teamId)
  if (!item) return null
  const challenges = new Map(
    Object.entries(board.challenges).flatMap(([category, list]) =>
      list.map((challenge) => [challenge.id, { category, first: challenge.bloods?.[0]?.id }] as const)
    )
  )
  const solved = new Set<number>()
  const firsts = new Set<number>()
  const categories = new Map<string, number>()
  for (const solve of item.solvedChallenges) {
    if (solve.type === SubmissionType.Unaccepted) continue
    const meta = challenges.get(solve.id)
    if (meta?.first !== undefined ? meta.first === teamId : solve.type === SubmissionType.FirstBlood)
      firsts.add(solve.id)
    if (solved.has(solve.id)) continue
    solved.add(solve.id)
    if (meta) categories.set(meta.category, (categories.get(meta.category) ?? 0) + 1)
  }
  return {
    game,
    rank: item.rank,
    score: item.score,
    division: board.divisions.find(({ id }) => id === item.divisionId)?.name,
    solved: solved.size,
    firsts: firsts.size,
    categories: [...categories].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  }
}

export type TeamMatch = NonNullable<ReturnType<typeof teamMatch>>
