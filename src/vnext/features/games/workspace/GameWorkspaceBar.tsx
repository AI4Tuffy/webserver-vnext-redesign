import { ArrowLeft, Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import type { DetailedGameInfoModel } from '@Api'
import { SegmentedControl, segmentedItemClassName } from '../../../shared/SegmentedControl'
import { gameModulesFor } from '../gameModules'
import styles from './GameWorkspaceShell.module.css'

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'offline'

const connectionMessages = { connecting: '连接中', reconnecting: '重连中', offline: '离线' }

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
      {value}
    </span>
  )
}

export function GameWorkspaceBar({
  game,
  id,
  connection,
}: {
  game: Pick<DetailedGameInfoModel, 'title' | 'gameType' | 'start' | 'end'>
  id: number
  connection: ConnectionState
}) {
  const { pathname } = useLocation()
  const title = game.title || `比赛 ${id}`
  return (
    <header aria-label="比赛工作区" className={styles.workspaceBar}>
      <Link aria-label={`返回赛事详情，${title}`} className={styles.gameLink} title={title} to={`/games/${id}`}>
        <ArrowLeft aria-hidden="true" size={16} />
        <span className={styles.gameName}>{title}</span>
      </Link>
      <SegmentedControl activeKey={pathname} aria-label="比赛模块" as="nav" className={styles.moduleNav} size="sm">
        {gameModulesFor(game.gameType).map((module) => {
          const Icon = module.icon
          const content = (
            <>
              <Icon aria-hidden="true" className={styles.moduleIcon} size={15} />
              {module.shortLabel}
            </>
          )
          return module.implemented ? (
            <NavLink className={segmentedItemClassName} key={module.id} to={`/games/${id}/${module.id}`}>
              {content}
            </NavLink>
          ) : (
            <span aria-disabled="true" className={`${segmentedItemClassName} ${styles.modulePending}`} key={module.id}>
              {content}
            </span>
          )
        })}
      </SegmentedControl>
      <div className={styles.status}>
        <GameCountdown start={game.start} end={game.end} />
        {connection !== 'connected' && (
          <span className={styles.connection} role="status">
            {connectionMessages[connection]}
          </span>
        )}
      </div>
    </header>
  )
}
