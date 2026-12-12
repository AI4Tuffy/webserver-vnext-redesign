import { Play, RefreshCw, Square } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { ActionButton, InlineFeedback, VNextConfirmDialog } from '../../../shared/Interaction'
import { DataState } from '../../../shared/Primitives'
import { SegmentedControl, segmentedItemClassName } from '../../../shared/SegmentedControl'
import { errorMessage } from '../../../shared/errors'
import { useMediaQuery } from '../../../shared/useMediaQuery'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import { awdpPhase, patchMeta, phaseMeta } from '../../awdp/awdpDomain'
import type { AwdpMonitorState } from '../../awdp/useAwdpMonitor'
import { gameLifecycle } from '../games/gamePresentation'
import type { GameAdminOutletContext } from '../games/GameAdminShell'
import {
  AdminPageHeader,
  MetricItem,
  MetricStrip,
  PageShell,
  StatusBadge,
} from '../shared/AdminWorkbench'
import styles from './AdminAwdp.module.css'
import { AwdpAttackLogPanel, AwdpPatchLogPanel, AwdpScoreboardPanel } from './AwdpAuditPanels'
import { AwdpRuntimePanel } from './AwdpRuntimePanel'
import { AwdpServicePanel } from './AwdpServicePanel'
import { awdpServiceWarnings } from './awdpServiceForm'
import { useAdminAwdpController } from './useAdminAwdpController'

type Tab = 'attacks' | 'patches' | 'runtime' | 'scoreboard' | 'services'
const tabs: Array<{ id: Tab; label: string; short: string }> = [
  { id: 'services', label: '服务配置', short: '服务' },
  { id: 'runtime', label: '轮次与实例', short: '实例' },
  { id: 'patches', label: '补丁记录', short: '补丁' },
  { id: 'attacks', label: '攻击日志', short: '日志' },
  { id: 'scoreboard', label: 'AWDP 榜单', short: '榜单' },
]

function MonitorBadge({ state, archived }: { state: AwdpMonitorState; archived: boolean }) {
  if (state === 'connected') return <StatusBadge tone="success">实时监视已连接</StatusBadge>
  if (state === 'offline') return <StatusBadge tone={archived ? 'neutral' : 'danger'}>实时监视已断开</StatusBadge>
  return <StatusBadge tone="warning">{state === 'reconnecting' ? '正在重新连接' : '正在连接实时监视'}</StatusBadge>
}

export function AdminAwdpPage() {
  const { game } = useOutletContext<GameAdminOutletContext>()
  const gameId = game.id as number
  const compact = useMediaQuery('(max-width: 600px)')
  const controller = useAdminAwdpController(gameId)
  const [params, setParams] = useSearchParams()
  const [lifecycleAction, setLifecycleAction] = useState<'start' | 'stop' | null>(null)
  const requestedTab = params.get('tab') as Tab | null
  const tab: Tab = tabs.some((item) => item.id === requestedTab) ? requestedTab! : 'services'
  useVNextPageTitle(`${game.title} · AWDP 管理`)

  const setTab = (nextTab: Tab) => {
    const next = new URLSearchParams(params)
    next.set('tab', nextTab)
    setParams(next, { replace: true })
  }
  const metrics = useMemo(() => {
    const snapshot = controller.snapshot
    return {
      running: snapshot?.instances.filter((item) => item.running).length ?? 0,
      instances: snapshot?.instances.length ?? 0,
      completeServices: snapshot?.services.filter((service) => awdpServiceWarnings(service).length === 0).length ?? 0,
      successfulPatches:
        snapshot?.patches.filter((patch) => patchMeta(patch.finalStatus).tone === 'success').length ?? 0,
    }
  }, [controller.snapshot])

  if (controller.loading && !controller.snapshot)
    return <DataState description="正在读取服务、轮次和运行实例。" loading title="AWDP 管理加载中" />
  if (!controller.snapshot)
    return (
      <DataState
        description={errorMessage(controller.error, '当前比赛没有 AWDP 配置，或接口暂不可用。')}
        title="无法打开 AWDP 管理"
      />
    )
  const snapshot = controller.snapshot
  const phase = phaseMeta(snapshot.status.status)
  const stage = awdpPhase(snapshot.status.status)
  const running = stage === 'attack' || stage === 'patch'
  const archived = stage === 'finished' && gameLifecycle(game) === 'ended'
  const readyToStart = snapshot.services.length > 0 && metrics.completeServices === snapshot.services.length
  const executeLifecycle = async () => {
    if (!lifecycleAction) return false
    const success = await controller.setRunning(lifecycleAction === 'start')
    if (success) setLifecycleAction(null)
    return success
  }

  return (
    <PageShell variant="studio">
      <AdminPageHeader
        actions={
          <>
            <MonitorBadge archived={archived} state={controller.monitorState} />
            {!archived || readyToStart ? (
              <ActionButton
                disabled={controller.operation !== null || running || !readyToStart}
                icon={<Play size={16} />}
                onClick={() => setLifecycleAction('start')}
                tone="primary"
                type="button"
              >
                开始 AWDP
              </ActionButton>
            ) : null}
            {!archived ? (
              <ActionButton
                disabled={controller.operation !== null || !running}
                icon={<Square size={15} />}
                onClick={() => setLifecycleAction('stop')}
                tone="danger"
                type="button"
              >
                停止当前轮次
              </ActionButton>
            ) : null}
            <ActionButton
              disabled={controller.refreshing}
              icon={<RefreshCw size={16} />}
              onClick={controller.refresh}
              type="button"
            >
              刷新
            </ActionButton>
          </>
        }
        title={archived ? 'AWDP 赛后记录' : 'AWDP 管理'}
      />
      <MetricStrip>
        <MetricItem
          detail={`第 ${snapshot.status.currentRound} 轮`}
          label="当前阶段"
          tone={phase.tone}
          value={phase.label}
        />
        {archived ? (
          <MetricItem detail={`${snapshot.services.length} 个服务`} label="上榜队伍" value={snapshot.scoreboard.length} />
        ) : (
          <MetricItem
            detail={`${metrics.completeServices} 个含 Checker 与 Exp`}
            label="服务配置"
            tone={readyToStart ? 'success' : 'warning'}
            value={`${metrics.completeServices}/${snapshot.services.length}`}
          />
        )}
        <MetricItem
          detail="运行 / 全部"
          label="队伍实例"
          tone={metrics.running === metrics.instances && metrics.instances ? 'success' : 'neutral'}
          value={`${metrics.running}/${metrics.instances}`}
        />
        <MetricItem
          detail="漏洞验证成功"
          label="有效补丁"
          tone={metrics.successfulPatches ? 'success' : 'neutral'}
          value={metrics.successfulPatches}
        />
      </MetricStrip>
      {controller.feedback ? (
        <InlineFeedback tone={controller.feedback.tone}>{controller.feedback.message}</InlineFeedback>
      ) : null}
      {controller.error ? (
        <InlineFeedback tone="danger">
          {errorMessage(controller.error, 'AWDP 状态刷新失败，当前显示最后一次有效快照。')}
        </InlineFeedback>
      ) : null}
      {!archived && !running && !readyToStart ? (
        <InlineFeedback>开始 AWDP 前至少需要一个服务，并为每个服务配置 Checker 与 Exp 脚本。</InlineFeedback>
      ) : null}
      <SegmentedControl activeKey={tab} aria-label="AWDP 管理视图" as="nav" className={styles.tabs} size="sm">
        {tabs.map((item) => (
          <button
            aria-label={item.label}
            aria-current={tab === item.id ? 'page' : undefined}
            className={segmentedItemClassName}
            key={item.id}
            onClick={() => setTab(item.id)}
            type="button"
          >
            {compact ? item.short : item.label}
          </button>
        ))}
      </SegmentedControl>
      <section className={styles.workspace} key={tab}>
        {tab === 'services' ? (
          <AwdpServicePanel
            images={controller.images}
            onDelete={controller.deleteService}
            onSave={controller.saveService}
            operation={controller.operation}
            services={snapshot.services}
          />
        ) : null}
        {tab === 'runtime' ? (
          <AwdpRuntimePanel
            instances={snapshot.instances}
            onAction={controller.runInstanceAction}
            operation={controller.operation}
          />
        ) : null}
        {tab === 'patches' ? <AwdpPatchLogPanel patches={snapshot.patches} /> : null}
        {tab === 'attacks' ? <AwdpAttackLogPanel logs={snapshot.attackLogs} /> : null}
        {tab === 'scoreboard' ? <AwdpScoreboardPanel scoreboard={snapshot.scoreboard} /> : null}
      </section>
      <VNextConfirmDialog
        confirmLabel={lifecycleAction === 'start' ? '确认开始' : '确认停止'}
        confirmationText={lifecycleAction === 'start' ? game.title : undefined}
        description={lifecycleAction === 'start' ? '已通过报名的队伍将获得服务实例。' : undefined}
        message={
          lifecycleAction === 'start'
            ? `${snapshot.services.length} 个服务将进入部署。请确认 Checker、Exp、镜像和节点容量均已验证。`
            : '将结束当前轮次并清理比赛实例。'
        }
        onClose={() => setLifecycleAction(null)}
        onConfirm={executeLifecycle}
        open={Boolean(lifecycleAction)}
        title={lifecycleAction === 'start' ? '开始 AWDP？' : '停止当前 AWDP？'}
      />
    </PageShell>
  )
}
