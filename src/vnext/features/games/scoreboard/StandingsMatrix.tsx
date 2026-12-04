import { Check } from 'lucide-react'
import { useMemo } from 'react'
import type { ChallengeInfo, ChallengeItem, DivisionItem, ScoreboardItem } from '@Api'
import { DataTable, type DataColumn } from '../../../shared'
import styles from './StandingsMatrix.module.css'
import { acceptedFlags, challengeResult, formatStamp } from './scoreboardData'

export function MatrixLegend() {
  return (
    <div className={styles.legend} aria-label="解题图例">
      <span className={styles.legendKey}>
        <i className={styles.seal} data-kind="first" aria-hidden>
          1
        </i>
        一血
      </span>
      <span className={styles.legendKey}>
        <i className={styles.seal} data-kind="podium" aria-hidden>
          2
        </i>
        二、三血
      </span>
      <span className={styles.legendKey}>
        <i className={styles.seal} data-kind="solved" aria-hidden>
          <Check size={11} />
        </i>
        已解
      </span>
    </div>
  )
}

export function StandingsMatrix({
  items,
  challenges,
  divisions,
  divisionId,
  myTeamId,
  maxScore,
}: {
  items: ScoreboardItem[]
  challenges: ChallengeInfo[]
  divisions: DivisionItem[]
  divisionId: number
  myTeamId?: number
  maxScore: number
}) {
  const rows = useMemo(() => {
    const flagCounts = new Map(challenges.map((challenge) => [challenge.id, Math.max(1, challenge.totalFlags || 1)]))
    return items.map((team) => {
      const flags = new Map<number, ChallengeItem[]>()
      for (const solve of acceptedFlags(team)) {
        const entries = flags.get(solve.id)
        if (entries) entries.push(solve)
        else flags.set(solve.id, [solve])
      }
      let completed = 0
      for (const [id, entries] of flags) {
        if (new Set(entries.map((flag) => flag.flagId)).size >= (flagCounts.get(id) ?? 1)) completed++
      }
      return { team, rank: (divisionId ? team.divisionRank : team.rank) ?? 0, flags, completed }
    })
  }, [items, challenges, divisionId])

  const divisionNames = new Map(divisions.map((entry) => [entry.id, entry.name]))
  const columns: DataColumn<(typeof rows)[number]>[] = [
    {
      id: 'rank',
      header: '名次',
      width: 'compact',
      render: ({ rank }) => (
        <span className={styles.rank} data-place={rank}>
          {rank > 0 ? String(rank).padStart(2, '0') : '—'}
        </span>
      ),
    },
    {
      id: 'team',
      header: '战队',
      render: ({ team }) => (
        <div className={styles.team}>
          <div className={styles.teamHead}>
            <strong>{team.name}</strong>
            {team.id === myTeamId && <span className={styles.own}>本队</span>}
          </div>
          <span className={styles.meta}>
            {divisions.length > 1 && team.divisionId && divisionNames.has(team.divisionId)
              ? divisionNames.get(team.divisionId) + ' · '
              : ''}
            {team.lastSubmissionTime > 0 ? '最后得分 ' + formatStamp(team.lastSubmissionTime) : '尚无得分'}
          </span>
        </div>
      ),
    },
    {
      id: 'score',
      header: '总分',
      align: 'right',
      width: 'compact',
      render: ({ team }) => (
        <div
          className={styles.score}
          title={`CTF ${team.ctfScore} · AWDP ${team.awdScore} · 渗透 ${team.pentestScore}`}
        >
          <strong>{team.score}</strong>
          <progress
            aria-hidden="true"
            className={styles.scoreLine}
            value={Math.max(0, team.score)}
            max={Math.max(maxScore, 1)}
          />
        </div>
      ),
    },
    {
      id: 'completed',
      header: '已解',
      width: 'compact',
      align: 'right',
      render: ({ completed }) => <span className={styles.number}>{completed}</span>,
    },
    ...challenges.map(
      (challenge, i): DataColumn<(typeof rows)[number]> => ({
        id: 'challenge-' + challenge.id,
        width: 'compact',
        header: (
          <span
            className={styles.challenge}
            title={challenge.title}
            aria-label={`${challenge.title}，${challenge.score} 分`}
          >
            <span className={styles.challengeName}>
              {challenge.title.replace(/^\d+\s*[·.、]\s*/, '') || String(i + 1).padStart(2, '0')}
            </span>
            <small className={styles.meta}>{challenge.score} 分</small>
          </span>
        ),
        render: ({ team, flags }) => {
          const cell = challengeResult(challenge, team, flags.get(challenge.id) ?? [])
          const description = `${challenge.title} · ${cell.description}`
          return (
            <span className={styles.seal} data-kind={cell.kind} role="img" aria-label={description} title={description}>
              {cell.kind === 'solved' ? <Check size={14} aria-hidden /> : cell.mark}
            </span>
          )
        },
      })
    ),
  ]
  return (
    <DataTable
      caption="积分排名与各题解出情况"
      columns={columns}
      rows={rows}
      rowKey={({ team }) => team.id}
      rowClassName={({ team }) => (team.id === myTeamId ? styles.mine : undefined)}
    />
  )
}
