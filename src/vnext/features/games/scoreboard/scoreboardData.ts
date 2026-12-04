import {
  SubmissionType,
  type ChallengeInfo,
  type ChallengeItem,
  type ScoreboardItem,
  type TimeLine,
  type TimeLineItem,
} from '@Api'

const clock = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
const stamp = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export const formatClock = (time: number) => (time > 0 ? clock.format(time) : '—')
export const formatStamp = (time: number) => (time > 0 ? stamp.format(time) : '尚无得分')

/** Each awarded flag is a scoring event. A multi-flag challenge is complete only after all its flags. */
export function acceptedFlags(item: ScoreboardItem) {
  return (item.solvedChallenges ?? []).filter((solve) => solve.type !== SubmissionType.Unaccepted)
}

export function challengeResult(challenge: ChallengeInfo, team: ScoreboardItem, flags: ChallengeItem[]) {
  if (!flags.length) return { kind: 'open', mark: '', description: '未解出' }
  const goal = Math.max(1, challenge.totalFlags || 1)
  const total = new Set(flags.map((entry) => entry.flagId)).size
  const last = flags.reduce((latest, flag) => Math.max(latest, flag.time), 0)
  const when = last > 0 ? ' · ' + formatStamp(last) : ''
  if (total < goal)
    return { kind: 'partial', mark: `${total}/${goal}`, description: `已解 ${total}/${goal} 个分项${when}` }

  // The API awards bloods per flag; a multi-flag challenge has no single challenge-wide podium.
  if (goal === 1) {
    const rank = challenge.bloods?.findIndex((blood) => blood.id === team.id) ?? -1
    const types = [SubmissionType.FirstBlood, SubmissionType.SecondBlood, SubmissionType.ThirdBlood]
    const place = rank >= 0 && rank < 3 ? rank : types.indexOf(flags[0].type)
    if (place >= 0)
      return {
        kind: place === 0 ? 'first' : 'podium',
        mark: String(place + 1),
        description: ['一血', '二血', '三血'][place] + when,
      }
  }
  return { kind: 'solved', mark: '✓', description: '已解' + when }
}

export interface ScoreSeries {
  team: ScoreboardItem
  points: TimeLine[]
  ctfOnly: boolean
}

function withDistinctTimes(points: TimeLine[]) {
  const byTime = new Map<number, number>()
  for (const { time, score } of points) {
    if (time > 0 && Number.isFinite(time) && Number.isFinite(score)) byTime.set(time, score)
  }
  return Array.from(byTime, ([time, score]) => ({ time, score })).sort((a, b) => a.time - b.time)
}

export function scoreSeries(ranked: ScoreboardItem[], timelines: TimeLineItem[]): ScoreSeries[] {
  const reported = new Map<number, TimeLine[]>()
  // The overall timeline has divisionId 0; division-specific series fill gaps when an overall entry is missing.
  for (const line of [...timelines].sort((a, b) => Number(!!a.divisionId) - Number(!!b.divisionId))) {
    for (const team of line.teams ?? []) {
      if (team.items?.length && !reported.has(team.id)) reported.set(team.id, team.items)
    }
  }
  return ranked
    .filter((team) => team.rank > 0)
    .slice(0, 10)
    .map((team) => {
      const source = withDistinctTimes(reported.get(team.id) ?? [])
      if (source.length) return { team, points: source, ctfOnly: false }
      let score = 0
      const solves = acceptedFlags(team)
        .filter((solve) => solve.time > 0 && Number.isFinite(solve.score))
        .sort((a, b) => a.time - b.time)
      const points = withDistinctTimes(solves.map((solve) => ({ time: solve.time, score: (score += solve.score) })))
      return { team, points, ctfOnly: team.score !== team.ctfScore }
    })
}

/** Server timeline entries are cumulative, including any reductions or non-CTF scoring events. */
export function scoreAt(points: TimeLine[], at: number): number {
  let lo = 0
  let hi = points.length
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (points[mid].time <= at) lo = mid + 1
    else hi = mid
  }
  return lo ? points[lo - 1].score : 0
}
