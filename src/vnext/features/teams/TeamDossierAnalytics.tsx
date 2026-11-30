import { useState } from 'react'
import { Link } from 'react-router'
import { DataTable, SectionHeader, SurfaceCard } from '../../shared'
import { GrowthPlot } from '../../shared/GrowthPlot'
import { SkillRadar } from '../../shared/SkillRadar'
import styles from './TeamDossierAnalytics.module.css'
import type { TeamMatch } from './teamStatistics'
import type { useTeamDossierAnalytics } from './useTeamDossierAnalytics'

type Analytics = ReturnType<typeof useTeamDossierAnalytics>
type Axes = NonNullable<NonNullable<Analytics['roster']>['data']>['dimensions']
const date = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })

function TeamRadar({ axes }: { axes: Axes }) {
  const [selected, setSelected] = useState<string>()
  const strongest = axes.reduce((left, right) => (left.radarValue >= right.radarValue ? left : right))
  const current = axes.find((axis) => axis.id === selected) ?? strongest
  return (
    <figure className={styles.radarFigure}>
      <SkillRadar
        activeId={current.id}
        axes={axes}
        label="团队能力雷达，可使用左右方向键查看方向统计"
        onInspect={setSelected}
      />
      <figcaption aria-live="polite" className={styles.radarCaption}>
        <strong className={styles.direction}>{current.label}</strong>
        <span>
          {current.description} · 成员合计解出 {current.solved} 题
        </span>
      </figcaption>
    </figure>
  )
}

function MatchHistory({ matches }: { matches: TeamMatch[] }) {
  const directions = (row: TeamMatch) => row.categories.map(([name, count]) => name + ' ' + count).join(' · ')
  return (
    <DataTable
      caption="本队公开参赛记录"
      density="comfortable"
      rows={matches}
      rowKey={(match) => match.game.id}
      columns={[
        {
          id: 'event',
          header: '赛事 / 赛区',
          render: (row) => (
            <div className={styles.identity}>
              <Link className={styles.gameLink} to={`/games/${row.game.id}/scoreboard`}>
                {row.game.title || '赛事 #' + row.game.id}
              </Link>
              <span className={styles.note}>
                {date.format(row.game.start)}
                {row.division && ' · ' + row.division}
              </span>
              <span className={styles.mobileStats}>
                解出 {row.solved} · 一血 {row.firsts}
                {row.categories.length > 0 && ' · ' + directions(row)}
              </span>
            </div>
          ),
        },
        {
          id: 'rank',
          header: '总排名',
          align: 'right',
          render: (row) => (
            <span className={styles.rank} data-podium={(row.rank > 0 && row.rank <= 3) || undefined}>
              {row.rank > 0 ? '#' + row.rank : '—'}
            </span>
          ),
        },
        { id: 'score', header: '得分', align: 'right', render: (row) => row.score.toLocaleString('zh-CN') },
        {
          id: 'solves',
          header: '解出 / 一血',
          visibility: 'desktop',
          align: 'right',
          render: (row) => row.solved + ' / ' + row.firsts,
        },
        { id: 'categories', header: '方向分布', visibility: 'desktop', render: (row) => directions(row) || '—' },
      ]}
    />
  )
}

export function TeamDossierAnalytics({ analytics }: { analytics: Analytics }) {
  const roster = analytics.roster?.data
  const history = analytics.history?.data
  const canChart = Boolean(roster?.available)
  const noMembers =
    analytics.roster?.failed || roster?.unavailable
      ? '成员的公开画像暂不可用。'
      : roster
        ? '当前没有可展示的成员画像。'
        : '正在读取成员画像…'
  return (
    <>
      <div className={styles.charts}>
        <SurfaceCard className={styles.card}>
          <SectionHeader title="团队能力雷达" description="近一年 · 各方向取成员最高能力值" />
          {canChart && roster ? <TeamRadar axes={roster.dimensions} /> : <p className={styles.empty}>{noMembers}</p>}
        </SurfaceCard>
        <SurfaceCard className={styles.card}>
          <SectionHeader title="团队解题成长趋势" description="近一年 · 按日累计成员解题增量" />
          {canChart && roster?.trend.length ? (
            <GrowthPlot metric="成员累计解题" timeline trend={roster.trend} />
          ) : (
            <p className={styles.empty}>{canChart ? '本年度暂无解题趋势。' : noMembers}</p>
          )}
        </SurfaceCard>
      </div>
      {roster?.unavailable || analytics.roster?.failed ? (
        <div className={styles.issue} role="status">
          {roster ? `已读取 ${roster.available} 位成员，另有 ${roster.unavailable} 份公开画像暂不可用。` : noMembers}
          <button className={styles.retry} onClick={analytics.retry} type="button">
            重新读取
          </button>
        </div>
      ) : null}
      <SurfaceCard className={styles.matches}>
        <SectionHeader
          title="参赛征战记录"
          description={history && history.matches.length > 0 ? '已开赛的公开积分榜 · 按开赛时间倒序' : undefined}
        />
        {history?.matches.length ? (
          <MatchHistory matches={history.matches} />
        ) : history ? (
          <Link className={styles.firstGame} to="/games">
            {history.unavailable ? '前往赛事中心 →' : '前往赛事中心报名首战 →'}
          </Link>
        ) : !history && !analytics.history?.failed ? (
          <p className={styles.note}>正在读取赛事积分榜…</p>
        ) : null}
        {history?.unavailable || analytics.history?.failed ? (
          <div className={styles.issue} role="status">
            {history ? `有 ${history.unavailable} 场赛事的积分榜暂不可读取。` : '赛事目录暂不可读取。'}
            <button className={styles.retry} onClick={analytics.retry} type="button">
              重新读取
            </button>
          </div>
        ) : null}
      </SurfaceCard>
    </>
  )
}
