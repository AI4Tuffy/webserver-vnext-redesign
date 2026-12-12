import { ArrowRight, ShieldCheck } from 'lucide-react'
import { DetailedGameInfoModel, ParticipationStatus } from '@Api'
import { ActionButton, ActionLink } from '../../shared/Interaction'
import { SurfaceCard } from '../../shared/Layout'
import { SectionHeader, StatusBadge } from '../../shared/Primitives'
import styles from './GameAdmissionTicket.module.css'
import { GamePoster } from './GamePosterArt'
import { GameListStatus } from './gameCatalog'
import { gameModulesFor } from './gameModules'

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
  authenticated,
  submitting,
  onJoin,
  onLeave,
}: {
  id: number
  game: DetailedGameInfoModel
  status: GameListStatus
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
      </div>
      <div className={styles.ticketStub}>
        {!authenticated ? (
          <ActionLink
            className={styles.action}
            tone={status === 'ended' ? 'secondary' : 'primary'}
            to={`/account/login?returnUrl=/games/${id}`}
          >
            {status === 'ended' ? '登录查看参赛状态' : '登录后报名'}
            <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
          </ActionLink>
        ) : null}
        {authenticated &&
        (!game.status ||
          game.status === ParticipationStatus.Unsubmitted ||
          game.status === ParticipationStatus.Rejected) &&
        status !== 'ended' ? (
          <ActionButton className={styles.action} onClick={onJoin} tone="primary" type="button">
            <span className={styles.callToAction}>
              {game.status === ParticipationStatus.Rejected ? '重新报名' : '报名参赛'}
              <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
            </span>
          </ActionButton>
        ) : null}
        {game.status === ParticipationStatus.Pending ? (
          <>
            <p className={styles.hint}>报名正在等待管理员审核，通过后会开放比赛工作区。</p>
            <ActionButton disabled={submitting} onClick={onLeave} type="button">
              撤回报名
            </ActionButton>
          </>
        ) : null}
        {game.status === ParticipationStatus.Accepted && status === 'upcoming' ? (
          <p className={styles.hint}>报名已通过，比赛开始后将自动开放对应工作区。</p>
        ) : null}
        {game.status === ParticipationStatus.Accepted && status === 'ongoing' && entry ? (
          <ActionLink className={styles.action} tone="primary" to={`/games/${id}/${entry.id}`}>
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
          <ActionLink className={styles.action} tone="primary" to={`/games/${id}/${entry.id}`}>
            查看{entry.label}
            <ArrowRight aria-hidden="true" className={styles.arrow} size={16} />
          </ActionLink>
        ) : null}
        {status !== 'upcoming' && scoreboard && (
          <ActionLink to={`/games/${id}/${scoreboard.id}`}>{scoreboard.label}</ActionLink>
        )}
      </div>
    </SurfaceCard>
  )
}
