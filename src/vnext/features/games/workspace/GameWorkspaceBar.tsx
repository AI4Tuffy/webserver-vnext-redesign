import { ArrowLeft, Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import type { DetailedGameInfoModel, ScoreboardItem } from '@Api'
import { ActionLink } from '../../../shared/Interaction'
import { SegmentedControl, segmentedItemClassName } from '../../../shared/SegmentedControl'
import { gameModulesFor } from '../gameModules'
import styles from './GameWorkspaceShell.module.css'

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'offline'

function GameCountdown({ start, end }: Pick<DetailedGameInfoModel, 'start' | 'end'>) {
  const [now, setNow] = useState(Date.now)
  const beforeStart = Boolean(start && now < start)
  const target = beforeStart ? start : end
  const counting = Boolean(target && now < target)
  useEffect(() => {
    if (!counting) return
    const tick = () => {
      if (!document.hidden) setNow(Date.now())
    }
    const timer = window.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [counting])
  if (!counting || !target) return null
  const seconds = Math.max(0, Math.floor((target - now) / 1000))
  const days = Math.floor(seconds / 86400)
  const parts = [Math.floor((seconds % 86400) / 3600), Math.floor((seconds % 3600) / 60)]
  if (!days) parts.push(seconds % 60)
  const value = (days ? `${days}天 ` : '') + parts.map((n) => String(n).padStart(2, '0')).join(':')
  const label = beforeStart ? '距离开始' : '距离结束'
  return (
    <span aria-label={`${label} ${value}`} className={styles.countdown} role="timer" title={label}>
      <Clock3 aria-hidden="true" className={styles.clockIcon} size={14} />
      <span className={styles.countdownLabel}>{label}</span>
      <span className={styles.countdownValue}>{value}</span>
    </span>
  )
}

export function GameWorkspaceBar({
  game,
  id,
  connection,
  team,
}: {
  game: Pick<DetailedGameInfoModel, 'title' | 'gameType' | 'start' | 'end'>
  id: number
  connection: ConnectionState
  team?: { name: string; standing?: Pick<ScoreboardItem, 'rank' | 'score'> | null }
}) {
  const { pathname } = useLocation()
  const title = game.title || `比赛 ${id}`
  return (
    <header aria-label="比赛工作区" className={styles.workspaceBar}>
      <ActionLink aria-label={`返回赛事详情，${title}`} className={styles.gameLink}
        icon={<ArrowLeft aria-hidden="true" size={16} />} shape="pill" size="sm" to={`/games/${id}`}>
        <span><span className={styles.returnPrefix}>返回</span>赛事详情</span>
      </ActionLink>
      {team && (
        <span className={styles.team} title={`本队 · ${team.name}`}>
          <span className={styles.teamName}>{team.name}</span>
          {team.standing && (
            <span className={styles.teamRank}>
              <span className={styles.teamSeparator}>· </span>
              {team.standing.rank > 0 && `#${team.standing.rank} · `}{team.standing.score} 分
            </span>
          )}
        </span>
      )}
      <SegmentedControl activeKey={pathname} aria-label="比赛模块" as="nav" className={styles.moduleNav} size="sm">
        {gameModulesFor(game.gameType).filter((module) => module.implemented).map((module) => {
          const Icon = module.icon
          return (
            <NavLink className={segmentedItemClassName} key={module.id} to={`/games/${id}/${module.id}`}>
              <Icon aria-hidden="true" className={styles.moduleIcon} size={15} />
              {module.shortLabel}
            </NavLink>
          )
        })}
      </SegmentedControl>
      <GameCountdown start={game.start} end={game.end} />
      {connection === 'reconnecting' && <span className={styles.connection} role="status">重连中</span>}
    </header>
  )
}
