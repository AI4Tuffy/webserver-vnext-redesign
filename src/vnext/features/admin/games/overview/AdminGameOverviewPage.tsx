import { ArrowRight, RefreshCw } from 'lucide-react'
import { useOutletContext } from 'react-router'
import { GameType, ParticipationStatus } from '@Api'
import { ActionButton, ActionLink, HairlineList, PageShell, SectionHeader } from '../../../../shared'
import { useVNextPageTitle } from '../../../../shared/useVNextPageTitle'
import { formatAdminDate } from '../../shared/adminFormat'
import { AdminPageHeader } from '../../shared/AdminWorkbench'
import type { GameAdminOutletContext } from '../GameAdminShell'
import { noticeSummary } from '../gameOperationsPresentation'
import { GameDeskRow } from './GameDeskRow'
import { useGameOverview } from './useGameOverview'
import styles from './GameDesk.module.css'

type Overview = ReturnType<typeof useGameOverview>
const pendingRoute = `review?status=${ParticipationStatus.Pending}`
const headings = { scheduled: '筹备进度', running: '赛中事务', ended: '赛后核对' }

function nextTask(game: GameAdminOutletContext['game'], data: Overview) {
  if (data.lifecycle === 'ended') {
    return { caption: '比赛已结束', title: '成绩与赛后资料', action: '查看资料', route: 'results' }
  }
  if (data.lifecycle === 'scheduled') {
    if (data.pending) {
      return { caption: '赛前核对', title: `${data.pending} 支队伍待审核`, action: '处理报名', route: pendingRoute }
    }
    return game.hidden
      ? { caption: '赛前核对', title: '比赛尚未公开', action: '检查设置', route: 'info' }
      : { caption: '赛前核对', title: '比赛已公开', action: '查看报名', route: 'review' }
  }
  const awdp = data.content.find(item => item.id === 'awdp')
  if (game.gameType === GameType.AWDP && awdp) {
    const title = awdp.request.error ? '轮次读取失败' : awdp.request.isLoading ? '读取中…' : awdp.summary
    return { caption: '当前轮次', title, action: '查看轮次', route: 'awdp-services?tab=runtime' }
  }
  if (data.active) {
    return { caption: '当前阶段', title: data.active.name, action: '查看赛程', route: 'phases' }
  }
  return { caption: '比赛进行中', title: `${formatAdminDate(game.end, false)} 结束`, action: '查看赛程', route: 'phases' }
}

export default function AdminGameOverviewPage() {
  const { game, now, mutateGame } = useOutletContext<GameAdminOutletContext>()
  const data = useGameOverview(game, now)
  const { lifecycle, teams, pending, accepted, notices, latest, content } = data
  const base = `/admin/games/${game.id}/`
  const task = nextTask(game, data)
  const reviewPending = pending && task.route !== pendingRoute
  const time = `${formatAdminDate(game.start, false)} – ${formatAdminDate(game.end, false)}`
  const teamSummary = teams.participations?.length ? `已通过 ${accepted} 支 · 待审核 ${pending} 支` : '暂无报名队伍'
  useVNextPageTitle(`${game.title} · 赛务总览`)

  return (
    <PageShell className={styles.page}>
      <AdminPageHeader
        title="赛务总览"
        description={time}
        actions={
          <ActionButton
            icon={<RefreshCw aria-hidden size={15} />}
            onClick={() => data.refresh(mutateGame)}
            loadingLabel="刷新中…"
            size="sm"
            type="button"
          >刷新总览</ActionButton>
        }
      />
      <section className={styles.banner}>
        <div>
          <div className={styles.caption}>{task.caption}</div>
          <div className={styles.headline}>{task.title}</div>
        </div>
        <ActionLink tone="primary" to={base + task.route}>{task.action}<ArrowRight aria-hidden size={16} /></ActionLink>
      </section>
      <section className={styles.block}>
        <SectionHeader title={headings[lifecycle]} />
        <HairlineList dimSiblings={false}>
          <GameDeskRow
            title="参赛队伍" summary={teamSummary} request={teams}
            action={reviewPending ? '处理报名' : '查看队伍'} to={base + (reviewPending ? pendingRoute : 'review')}
          />
          {lifecycle === 'ended' ? (
            <GameDeskRow
              title="赛后练习" summary={game.practiceMode ? '允许已报名选手继续练习' : '未开放'}
              action="检查设置" to={base + 'info'}
            />
          ) : (
            <GameDeskRow
              title="比赛公告" summary={latest ? noticeSummary(latest, 56) : '尚未发布公告'} request={notices}
              action="管理公告" to={base + 'notices'}
            />
          )}
          {!data.active && lifecycle !== 'ended' && (
            <GameDeskRow
              title="比赛阶段" request={data.phases} action="查看赛程" to={base + 'phases'}
              summary={data.phases.phases?.length ? `共 ${data.phases.phases.length} 个阶段` : '未划分阶段'}
            />
          )}
        </HairlineList>
      </section>
      <section className={styles.block}>
        <SectionHeader title="比赛内容" />
        <HairlineList dimSiblings={false}>
          {content.map(item => (
            <GameDeskRow
              key={item.id} title={item.label} summary={item.summary} request={item.request}
              action={item.id === 'awdp' ? '服务配置' : '进入管理'}
              to={base + item.route}
            />
          ))}
        </HairlineList>
      </section>
    </PageShell>
  )
}
