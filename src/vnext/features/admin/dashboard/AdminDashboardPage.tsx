import { AlertTriangle, RefreshCw } from 'lucide-react'
import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ImageStatus } from '@Api'
import {
  ActionButton,
  HairlineItem,
  HairlineList,
  InlineFeedback,
  MetricItem,
  MetricStrip,
  PageShell,
  SectionHeader,
  SplitWorkspace,
  StatusBadge,
} from '../../../shared'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import type { AdminLogEntry, DeploymentTask, GlobalInstanceInventory } from '../api'
import { instanceContextLabel, instanceKindLabel } from '../instances/instancePresentation'
import { adminLogActor, adminLogTitle } from '../logs/adminLogPresentation'
import { deploymentStageLabel, deploymentStatusMeta } from '../queue/deploymentQueuePresentation'
import { AdminPageHeader } from '../shared/AdminWorkbench'
import { formatAdminDate } from '../shared/adminFormat'
import styles from './AdminDashboardPage.module.css'
import { DashboardNodes } from './DashboardNodes'
import { DashboardSectionBoundary } from './DashboardSectionBoundary'
import { instancesNeedingAttention } from './dashboardSelectors'
import { useAdminDashboard } from './useAdminDashboard'

type Dashboard = ReturnType<typeof useAdminDashboard>

function Metrics({ dashboard }: { dashboard: Dashboard }) {
  const { metrics, nodes, images, instances } = dashboard
  const hasNodes = !nodes.error && nodes.nodes
  const inventory = !instances.error && instances.inventory
  const online = hasNodes ? `${metrics.onlineNodes} / ${metrics.totalNodes}` : '—'
  const schedulable = hasNodes ? metrics.schedulableNodes : '—'
  const active = inventory ? metrics.activeInstances : '—'
  const errors = !images.error && images.images ? metrics.imageErrors : '—'
  return (
    <MetricStrip className={styles.metrics}>
      <MetricItem
        label="在线节点"
        tone={hasNodes && metrics.totalNodes > metrics.onlineNodes ? 'warning' : 'neutral'}
        value={
          <Link className={styles.metric} to="/admin/nodes" aria-label={`在线节点 ${online}`}>
            {online}
          </Link>
        }
      />
      <MetricItem
        label="可调度节点"
        value={
          <Link className={styles.metric} to="/admin/nodes" aria-label={`可调度节点 ${schedulable}`}>
            {schedulable}
          </Link>
        }
      />
      <MetricItem
        label="活跃实例"
        value={
          <Link className={styles.metric} to="/admin/instances" aria-label={`活跃实例 ${active}`}>
            {active}
          </Link>
        }
        detail={
          inventory &&
          (inventory.source === 'legacy-containers'
            ? '仅统计传统容器'
            : inventory.loadedNodes < inventory.totalNodes
              ? `已读取 ${metrics.instanceCoverage} 个节点`
              : null)
        }
      />
      <MetricItem
        label="异常镜像"
        detail={images.error ? '镜像读取失败' : images.isLoading ? '读取中…' : null}
        tone={images.error || (errors !== '—' && errors > 0) ? 'danger' : 'neutral'}
        value={
          <Link
            className={styles.metric}
            to={`/admin/images?status=${ImageStatus.Error}`}
            aria-label={`异常镜像 ${errors}`}
          >
            {errors}
          </Link>
        }
      />
    </MetricStrip>
  )
}

function InstanceAlerts({ inventory }: { inventory: GlobalInstanceInventory }) {
  const risks = instancesNeedingAttention(inventory.items)
  if (!risks.length) return null
  return (
    <section>
      <SectionHeader title={`待关注实例（${risks.length}）`} route="/admin/instances" routeLabel="查看实例" />
      <HairlineList dimSiblings={false}>
        {risks.slice(0, 3).map(({ instance, status }) => (
          <HairlineItem
            key={`${instance.nodeId}:${instance.kind}:${instance.id}`}
            to={
              inventory.source === 'legacy-containers'
                ? '/admin/instances'
                : `/admin/instances?node=${encodeURIComponent(instance.nodeId)}`
            }
            title={<span className={styles.title}>{instance.name}</span>}
            meta={
              <span className={styles.meta}>
                {instanceKindLabel(instance.kind)} · {instance.nodeName} · {instanceContextLabel(instance)}
              </span>
            }
            trailing={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
          />
        ))}
      </HairlineList>
    </section>
  )
}

function QueueRows({ tasks }: { tasks: DeploymentTask[] }) {
  if (!tasks.length) return <p className={styles.empty}>暂无部署任务</p>
  return (
    <HairlineList dimSiblings={false}>
      {tasks.slice(0, 4).map((task) => {
        const status = deploymentStatusMeta(task.statusKey)
        return (
          <HairlineItem
            key={task.id}
            to={`/admin/queue?status=${encodeURIComponent(task.statusKey)}`}
            title={<span className={styles.title}>{task.requestLabel}</span>}
            meta={
              <span className={styles.meta}>
                {task.targetNodeLabel || '尚未分配'} · {deploymentStageLabel(task.stage, task.stageMessage)}
              </span>
            }
            trailing={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
          />
        )
      })}
    </HairlineList>
  )
}

function ErrorRows({ logs }: { logs: AdminLogEntry[] }) {
  const { t } = useTranslation('admin')
  const text = (key: string) => t(`logs.${key}`)
  if (!logs.length) return <p className={styles.empty}>暂无错误日志</p>
  return (
    <HairlineList dimSiblings={false}>
      {logs.slice(0, 4).map((log, index) => (
        <HairlineItem
          key={log.id ?? `${log.time}:${index}`}
          to="/admin/logs?level=Error"
          title={<span className={styles.title}>{adminLogTitle(log, text)}</span>}
          meta={
            <span className={styles.meta}>
              {formatAdminDate(log.time, false)} · {adminLogActor(log, text)}
            </span>
          }
          trailing={<AlertTriangle aria-hidden="true" className={styles.alert} size={16} />}
        />
      ))}
    </HairlineList>
  )
}

function DashboardData({
  name,
  request,
  children,
}: {
  name: string
  request: { isLoading: boolean; error: unknown }
  children: ReactNode
}) {
  return (
    <DashboardSectionBoundary name={name}>
      {request.error ? (
        <InlineFeedback tone="danger">{name}读取失败，请刷新概览重试。</InlineFeedback>
      ) : request.isLoading ? (
        <p className={styles.empty} role="status">
          正在读取{name}…
        </p>
      ) : (
        children
      )}
    </DashboardSectionBoundary>
  )
}

export function AdminDashboardPage() {
  useVNextPageTitle('运行概览')
  const dashboard = useAdminDashboard()
  const { instances, queue, logs } = dashboard
  return (
    <PageShell className={styles.page} gap="none">
      <AdminPageHeader
        actions={
          <ActionButton
            icon={<RefreshCw aria-hidden="true" size={16} />}
            loadingLabel="刷新中…"
            onClick={dashboard.refresh}
            type="button"
          >
            刷新概览
          </ActionButton>
        }
        title="运行概览"
      />
      <Metrics dashboard={dashboard} />
      <SplitWorkspace
        asideWidth="wide"
        stickyAside={false}
        aside={
          <div className={styles.column}>
            <DashboardData name="实例" request={instances}>
              {instances.inventory && <InstanceAlerts inventory={instances.inventory} />}
            </DashboardData>
            <section>
              <SectionHeader title="部署队列" route="/admin/queue" routeLabel="查看队列" />
              <DashboardData name="部署队列" request={queue}>
                <QueueRows tasks={queue.queue?.items ?? []} />
              </DashboardData>
            </section>
            <section>
              <SectionHeader title="近期错误" route="/admin/logs?level=Error" routeLabel="查看日志" />
              <DashboardData name="错误日志" request={logs}>
                <ErrorRows logs={logs.logs?.items ?? []} />
              </DashboardData>
            </section>
          </div>
        }
      >
        <DashboardNodes dashboard={dashboard} />
      </SplitWorkspace>
    </PageShell>
  )
}
