import { ArrowRight, ShieldCheck } from 'lucide-react'
import { DetailedGameInfoModel, ParticipationStatus } from '@Api'
import { ActionButton, ActionLink } from '../../shared/Interaction'
import { SurfaceCard } from '../../shared/Layout'
import { SectionHeader, StatusBadge } from '../../shared/Primitives'
import styles from './GameAdmissionTicket.module.css'
import { GamePoster } from './GamePosterArt'
import { GameListStatus } from './gameCatalog'
import { gameModulesFor } from './gameModules'

function durationLabel(target?: number, now = Date.now()) {
  if (!target) return ''
  const seconds = Math.max(0, Math.floor((target - now) / 1000))
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (days) return `${days} 天 ${hours} 小时`
  if (hours) return `${hours} 小时 ${minutes} 分`
  return `${minutes} 分 ${String(rest).padStart(2, '0')} 秒`
}

function participationStatus(status?: ParticipationStatus) {
  switch (status) {
    case ParticipationStatus.Accepted:
      return { label: '已通过', tone: 'success' as const }
    case ParticipationStatus.Pending:
      return { label: '待审核', tone: 'warning' as const }
    case ParticipationStatus.Rejected:
      return { label: '已拒绝', tone: 'neutral' as const }
    case ParticipationStatus.Suspended:
      return { label: '已暂停', tone: 'warning' as const }
    default:
      return { label: '未报名', tone: 'neutral' as const }
  }
}

export function GameAdmissionTicket({
  id,
  game,
  status,
  now,
  authenticated,
  submitting,
  onJoin,
  onLeave,
}: {
  id: number
  game: DetailedGameInfoModel
  status: GameListStatus
  now: number
  authenticated: boolean
  submitting: boolean
  onJoin: () => void
  onLeave: () => void
}) {
  const participation = participationStatus(game.status)
  const modules = gameModulesFor(game.gameType)
  const [entry] = modules
  const scoreboard = modules.find((item) => item.id.endsWith('scoreboard'))
  const accepted = game.status === ParticipationStatus.Accepted
  const countdownTarget = status === 'upcoming' ? game.start : status === 'ongoing' ? game.end : undefined
  const countdownLabel = status === 'upcoming' ? '距离开始' : '距离结束'

  return (
    <SurfaceCard className={styles.ticket} padding="none">
      <span className={styles.poster}>
        <GamePoster seed={id} src={game.poster} status={status} title={game.title} />
      </span>
      <div className={styles.ticketBody}>
        <SectionHeader
          actions={<StatusBadge tone={participation.tone}>{participation.label}</StatusBadge>}
          title="参赛状态"
        />
        {game.teamName ? (
          <div className={styles.currentTeam}>
            <ShieldCheck aria-hidden="true" size={18} />
            <span className={styles.teamInfo}>
              <small className={styles.label}>参赛战队</small>
              <strong className={styles.teamName}>{game.teamName}</strong>
            </span>
          </div>
        ) : null}
        {countdownTarget && countdownTarget > now ? (
          <div className={styles.countdown}>
            <span className={styles.label}>{countdownLabel}</span>
            <strong className={styles.remaining}>{durationLabel(countdownTarget, now)}</strong>
          </div>
        ) : null}
      </div>
      <div className={styles.ticketStub}>
        {!authenticated ? (
          <ActionLink
            className={styles.action}
            shape="pill"
            tone="primary"
            to={`/account/login?returnUrl=/games/${id}`}
          >
            登录后报名
            <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
          </ActionLink>
        ) : null}
        {authenticated &&
        (!game.status ||
          game.status === ParticipationStatus.Unsubmitted ||
          game.status === ParticipationStatus.Rejected) &&
        status !== 'ended' ? (
          <ActionButton className={styles.action} shape="pill" onClick={onJoin} tone="primary" type="button">
            <span className={styles.callToAction}>
              {game.status === ParticipationStatus.Rejected ? '重新报名' : '报名参赛'}
              <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
            </span>
          </ActionButton>
        ) : null}
        {game.status === ParticipationStatus.Pending ? (
          <>
            <p className={styles.hint}>报名正在等待管理员审核，通过后会开放比赛工作区。</p>
            <ActionButton disabled={submitting} shape="pill" onClick={onLeave} type="button">
              撤回报名
            </ActionButton>
          </>
        ) : null}
        {game.status === ParticipationStatus.Accepted && status === 'upcoming' ? (
          <p className={styles.hint}>报名已通过，比赛开始后将自动开放对应工作区。</p>
        ) : null}
        {game.status === ParticipationStatus.Accepted && status === 'ongoing' && entry ? (
          <ActionLink className={styles.action} shape="pill" tone="primary" to={`/games/${id}/${entry.id}`}>
            进入{entry.label}
            <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
          </ActionLink>
        ) : null}
        {game.status === ParticipationStatus.Suspended ? (
          <p className={styles.hint}>当前参赛资格已暂停，请联系比赛管理员。</p>
        ) : null}
        {status === 'ended' && !accepted ? (
          <p className={styles.hint}>比赛已结束，可查看公开结果或管理员允许的赛后内容。</p>
        ) : null}
        {status === 'ended' && entry ? (
          <ActionLink className={styles.action} shape="pill" tone="primary" to={`/games/${id}/${entry.id}`}>
            查看{entry.label}
            <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
          </ActionLink>
        ) : null}
        {status !== 'upcoming' && scoreboard && (
          <ActionLink shape="pill" to={`/games/${id}/${scoreboard.id}`}>
            {scoreboard.label}
          </ActionLink>
        )}
      </div>
    </SurfaceCard>
  )
}
