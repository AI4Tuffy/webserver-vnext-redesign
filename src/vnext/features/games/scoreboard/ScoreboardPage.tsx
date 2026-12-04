import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { ScoreboardModel } from '@Api'
import {
  DataState,
  FilterBar,
  PageShell,
  PopoverSelect,
  SearchInput,
  SegmentedControl,
  segmentedItemClassName,
  SurfaceCard,
} from '../../../shared'
import { useGameChallengeCatalog, useGameScoreboard } from '../gamePlayerApi'
import { useGameWorkspace } from '../workspace/GameWorkspaceShell'
import styles from './ScoreboardPage.module.css'
import { ScoreTrends } from './ScoreboardViews'
import { MatrixLegend, StandingsMatrix } from './StandingsMatrix'
import { acceptedFlags, formatClock, scoreSeries } from './scoreboardData'

export function ScoreboardPage() {
  const { gameId, game, revision } = useGameWorkspace()
  const ongoing = Date.now() >= (game.start ?? 0) && Date.now() < (game.end ?? 0)
  const { data: board, error, mutate } = useGameScoreboard(gameId, ongoing ? 30_000 : 0)
  const { data: teamInfo } = useGameChallengeCatalog(gameId, ongoing ? 30_000 : 0)
  useEffect(() => {
    if (revision > 0) void mutate()
  }, [mutate, revision])

  return (
    <PageShell className={styles.page}>
      <h1 className={styles.srOnly}>积分榜</h1>
      {error ? (
        <DataState description="积分榜尚未生成或当前账户无权查看。" title="积分榜加载失败" />
      ) : !board ? (
        <DataState loading title="积分榜加载中" />
      ) : (
        <ScoreboardReport board={board} start={game.start} myTeamId={teamInfo?.rank?.id} ongoing={ongoing} />
      )}
    </PageShell>
  )
}

export function ScoreboardReport({
  board,
  start,
  myTeamId,
  ongoing,
}: {
  board: ScoreboardModel
  start?: number | null
  myTeamId?: number
  ongoing: boolean
}) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const divisionId = Number(params.get('division')) || 0
  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: key === 'q', preventScrollReset: true })
  }
  const ranked = useMemo(
    () => [...board.items].sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity) || b.score - a.score),
    [board.items]
  )
  const challenges = useMemo(() => Object.values(board.challenges ?? {}).flat(), [board.challenges])
  const series = useMemo(() => scoreSeries(ranked, board.timelines ?? []), [ranked, board.timelines])
  const divisions = board.divisions ?? []
  const mine = ranked.find((team) => team.id === myTeamId)
  const above = mine && ranked.findLast((team) => team.rank > 0 && team.rank < mine.rank)
  const totals = useMemo(() => ranked.reduce((sum, team) => sum + acceptedFlags(team).length, 0), [ranked])
  const scoped = useMemo(
    () =>
      divisionId
        ? ranked
            .filter((team) => team.divisionId === divisionId)
            .sort((a, b) => (a.divisionRank || Infinity) - (b.divisionRank || Infinity))
        : ranked,
    [divisionId, ranked]
  )
  const keyword = query.trim().toLocaleLowerCase('zh-CN')
  const visible = scoped.filter(
    (team) => !keyword || `${team.name} ${team.bio ?? ''}`.toLocaleLowerCase('zh-CN').includes(keyword)
  )
  const maxScore = scoped.reduce((max, team) => Math.max(max, team.score), 0)
  const divisionOptions = [
    { label: '全部赛区', value: '' },
    ...divisions.map((d) => ({ label: d.name, value: String(d.id) })),
  ]
  const divisionValue = divisionId ? String(divisionId) : ''
  return (
    <>
      <SurfaceCard aria-label="赛况概览" className={styles.summary}>
        <dl className={styles.metrics}>
          <div>
            <dt className={styles.label}>参赛队伍</dt>
            <dd className={styles.value}>{ranked.length}</dd>
          </div>
          <div>
            <dt className={styles.label}>开放赛题</dt>
            <dd className={styles.value}>{board.challengeCount}</dd>
          </div>
          <div>
            <dt className={styles.label}>有效解出</dt>
            <dd className={styles.value}>
              {totals}
              <small className={styles.unit}>次</small>
            </dd>
          </div>
          <div>
            <dt className={styles.label}>{ongoing && <i className={styles.liveDot} aria-hidden />}最近更新</dt>
            <dd className={styles.value}>{formatClock(board.updateTimeUtc)}</dd>
          </div>
        </dl>
        {mine && (
          <div className={styles.report}>
            <div className={styles.mineHead}>
              <span className={styles.label}>本队</span>
              <strong>{mine.name}</strong>
            </div>
            <div className={styles.mineFacts}>
              {mine.rank > 0 && (
                <span>
                  第 <b>#{mine.rank}</b> 名
                </span>
              )}
              <span>
                <b>{mine.score}</b> 分
              </span>
              {above && (
                <span>
                  距前一名差 <b>{Math.max(0, above.score - mine.score)}</b> 分
                </span>
              )}
            </div>
          </div>
        )}
      </SurfaceCard>
      <ScoreTrends series={series} myTeamId={myTeamId} start={start} />
      <SurfaceCard aria-label="积分排名" className={styles.matrix}>
        <FilterBar>
          <div className={styles.matrixHeading}>
            <h2 className={styles.title}>积分排名</h2>
            <MatrixLegend />
          </div>
          <div className={styles.controls}>
            <SearchInput
              label="搜索战队"
              placeholder="搜索战队"
              value={query}
              size="sm"
              className={styles.search}
              onValueChange={(value) => updateFilter('q', value)}
            />
            {divisions.length > 2 ? (
              <PopoverSelect
                label="按赛区筛选"
                value={divisionValue}
                options={divisionOptions}
                onChange={(value) => updateFilter('division', value)}
              />
            ) : divisions.length > 0 || divisionId ? (
              <SegmentedControl activeKey={divisionValue} aria-label="按赛区筛选" role="group" size="sm">
                {divisionOptions.map(({ value, label }) => (
                  <button
                    type="button"
                    key={value}
                    className={segmentedItemClassName}
                    aria-pressed={value === divisionValue}
                    onClick={() => updateFilter('division', value)}
                  >
                    {label}
                  </button>
                ))}
              </SegmentedControl>
            ) : null}
          </div>
        </FilterBar>
        {visible.length ? (
          <StandingsMatrix
            items={visible}
            divisions={divisions}
            divisionId={divisionId}
            challenges={challenges}
            myTeamId={myTeamId}
            maxScore={maxScore}
          />
        ) : (
          <DataState
            spot="scan-sheet"
            title={ranked.length ? '没有符合条件的战队' : '尚无排名记录'}
            description={ranked.length ? '调整战队关键词或赛区后重试。' : '队伍成绩公布后会在这里显示。'}
          />
        )}
      </SurfaceCard>
    </>
  )
}
