import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ActionButton } from '../../../shared/Interaction'
import { SectionHeader } from '../../../shared/Primitives'
import { CraftedSpot } from '../../../shared/art/CraftedSpot'
import { errorMessage } from '../../../shared/errors'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import type { AdminLogEntry, DeploymentTask, GlobalInstanceItem, NodeSummary } from '../api'
import { instanceContextLabel, instanceKindLabel, instanceStatusMeta } from '../instances/instancePresentation'
import { adminLogActor, adminLogTitle } from '../logs/adminLogPresentation'
import { NodeTelemetryPanel } from '../nodes/NodeTelemetryPanel'
import { liveTelemetryNodes } from '../nodes/nodeTelemetry'
import { nodeStatusMeta, formatHeartbeat } from '../nodes/useAdminNodes'
import { deploymentStageLabel, deploymentStatusMeta } from '../queue/deploymentQueuePresentation'
import {
  AdminPageHeader,
  MetricItem,
  MetricStrip,
  PageShell,
  ResourceMeter,
  StatusBadge,
} from '../shared/AdminWorkbench'
import { formatAdminDate } from '../shared/adminFormat'
import styles from './AdminDashboardPage.module.css'
import { DashboardSectionBoundary } from './DashboardSectionBoundary'
import { useAdminDashboard } from './useAdminDashboard'

function NodeRows({ nodes }: { nodes: NodeSummary[] }) {
  if (!nodes.length) return <p className={styles.note}>注册节点后，可在此查看各节点负载和容量。</p>
  return (
    <div className={styles.nodeRows}>
      {nodes.slice(0, 6).map((node) => {
        const status = nodeStatusMeta(node.status)
        const live = liveTelemetryNodes([node]).length > 0
        return (
          <Link className={styles.nodeRow} key={node.id} to={`/admin/nodes/${node.id}`}>
            <div className={styles.rowIdentity}>
              <strong>{node.name}</strong>
              <small>{node.hostAddress}</small>
            </div>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            <div className={styles.nodeTelemetry}>
              <span>
                CPU <b>{live ? `${(node.cpuLoad * 100).toFixed(1)}%` : '—'}</b>
              </span>
              <span>
                内存 <b>{live ? `${(node.memoryLoad * 100).toFixed(1)}%` : '—'}</b>
              </span>
              <small>心跳 {formatHeartbeat(node.lastHeartbeat)}</small>
            </div>
            <ResourceMeter
              detail={`${node.allocatedContainers} 已分配 · ${node.reservedContainers} 已预留`}
              label="Docker"
              max={node.maxContainers}
              value={node.allocatedContainers + node.reservedContainers}
            />
            <ResourceMeter
              detail={`${node.allocatedVms} 已分配 · ${node.reservedVms} 已预留`}
              label="VM"
              max={node.maxVms}
              value={node.allocatedVms + node.reservedVms}
            />
          </Link>
        )
      })}
    </div>
  )
}

function QueueRows({ tasks }: { tasks: DeploymentTask[] }) {
  if (!tasks.length) return <p className={styles.note}>最近没有部署请求。</p>
  return (
    <div className={styles.compactRows}>
      {tasks.slice(0, 6).map((task) => {
        const status = deploymentStatusMeta(task.statusKey)
        return (
          <Link className={styles.compactRow} key={task.id} to={`/admin/queue?status=${task.statusKey}`}>
            <div className={styles.rowIdentity}>
              <strong>{task.requestLabel}</strong>
              <small>{task.targetNodeLabel}</small>
            </div>
            <span>{deploymentStageLabel(task.stage, task.stageMessage)}</span>
            <StatusBadge pulse={status.active} tone={status.tone}>
              {status.label}
            </StatusBadge>
          </Link>
        )
      })}
    </div>
  )
}

function InstanceRows({ instances }: { instances: GlobalInstanceItem[] }) {
  const risks = instances
    .filter(
      (instance) =>
        instanceStatusMeta(instance).tone === 'danger' ||
        (instance.expectedStopAt ?? Infinity) < Date.now() + 15 * 60_000
    )
    .slice(0, 6)
  if (!risks.length) return <p className={styles.note}>暂无异常或即将到期的实例。</p>
  return (
    <div className={styles.compactRows}>
      {risks.map((instance) => {
        const status = instanceStatusMeta(instance)
        return (
          <Link
            className={styles.compactRow}
            key={`${instance.nodeId}:${instance.kind}:${instance.id}`}
            to={`/admin/instances?node=${instance.nodeId}`}
          >
            <div className={styles.rowIdentity}>
              <strong>{instance.name}</strong>
              <small>{instanceContextLabel(instance)}</small>
            </div>
            <span>
              {instanceKindLabel(instance.kind)} · {instance.nodeName}
            </span>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          </Link>
        )
      })}
    </div>
  )
}

function ErrorRows({ logs }: { logs: AdminLogEntry[] }) {
  const { t } = useTranslation('admin')
  const text = (key: string) => t(`logs.${key}`)
  if (!logs.length) return <p className={styles.note}>最近没有错误记录。</p>
  return (
    <div className={styles.errorRows}>
      {logs.slice(0, 6).map((log, index) => (
        <div className={styles.errorRow} key={log.id ?? `${log.time}:${index}`}>
          <AlertTriangle aria-hidden="true" className={styles.errorIcon} size={16} />
          <div className={styles.rowIdentity}>
            <strong>{adminLogTitle(log, text)}</strong>
            <small>
              {adminLogActor(log, text)} · {formatAdminDate(log.time)}
            </small>
          </div>
        </div>
      ))}
    </div>
  )
}

export function AdminDashboardPage() {
  const dashboard = useAdminDashboard()
  const { metrics, nodes, instances, images, logs, queue } = dashboard
  useVNextPageTitle('运行概览')

  const sources = [
    { label: '节点', route: '/admin/nodes', error: nodes.error },
    { label: '镜像', route: '/admin/images?status=2', error: images.error },
    { label: '实例', route: '/admin/instances', error: instances.error },
    { label: '部署队列', route: '/admin/queue', error: queue.error },
    { label: '日志', route: '/admin/logs?level=Error', error: logs.error },
  ]
  const failed = sources.filter((source) => source.error)
  const reasons = [...new Set(failed.map((source) => errorMessage(source.error, '请稍后重试。')))]
  const hasNodes = Boolean(nodes.nodes && !nodes.error)
  const hasImages = Boolean(images.images && !images.error)
  const hasInstances = Boolean(instances.inventory && !instances.error)
  const coverage =
    instances.inventory?.source === 'legacy-containers' ? '仅传统比赛容器' : `节点覆盖 ${metrics.instanceCoverage}`

  return (
    <PageShell variant="studio">
      <AdminPageHeader
        actions={
          <ActionButton
            loading={dashboard.manualRefreshing}
            loadingLabel="正在刷新概览"
            icon={<RefreshCw size={16} />}
            onClick={dashboard.refresh}
            type="button"
          >
            刷新概览
          </ActionButton>
        }
        title="运行概览"
      />
      {failed.length ? (
        <section aria-label="读取失败" className={styles.failure} role="alert">
          {failed.length === sources.length ? <CraftedSpot className={styles.failureArt} kind="node-cursor" /> : null}
          <div className={styles.failureCopy}>
            <strong className={styles.failureTitle}>
              {failed.length === sources.length ? '运行数据暂时不可用' : '部分运行数据未能更新'}
            </strong>
            <span>{reasons.join(' ')}</span>
            <div className={styles.failureSources}>
              {failed.map(({ label, route }) => (
                <Link className={styles.sourceLink} key={route} to={route}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
      {nodes.isLoading || images.isLoading || queue.isLoading || instances.isLoading || logs.isLoading ? (
        <p className={styles.note} role="status">
          正在读取运行数据…
        </p>
      ) : null}
      {hasNodes || hasImages || hasInstances ? (
        <MetricStrip>
          <MetricItem
            detail="在线或繁忙"
            label="节点在线"
            tone={
              !hasNodes || !metrics.totalNodes
                ? 'neutral'
                : metrics.onlineNodes === metrics.totalNodes
                  ? 'success'
                  : 'warning'
            }
            value={hasNodes ? `${metrics.onlineNodes} / ${metrics.totalNodes}` : '—'}
          />
          <MetricItem detail="允许接收新任务" label="可调度节点" value={hasNodes ? metrics.schedulableNodes : '—'} />
          <MetricItem
            detail={hasInstances ? coverage : undefined}
            label="活跃实例"
            value={hasInstances ? metrics.activeInstances : '—'}
          />
          <MetricItem
            detail={
              hasImages ? (
                <Link className={styles.sourceLink} to="/admin/images?status=2">
                  查看异常模板
                </Link>
              ) : undefined
            }
            label="异常镜像"
            tone={hasImages && metrics.imageErrors ? 'danger' : 'neutral'}
            value={hasImages ? metrics.imageErrors : '—'}
          />
        </MetricStrip>
      ) : null}
      <DashboardSectionBoundary name="负载趋势">
        <NodeTelemetryPanel nodes={nodes.nodes ?? []} loading={nodes.isLoading} failed={Boolean(nodes.error)} />
      </DashboardSectionBoundary>
      {hasNodes ? (
        <DashboardSectionBoundary name="节点容量">
          <section className={styles.section}>
            <SectionHeader routeLabel="管理节点" title="节点负载与容量" route="/admin/nodes" />
            <NodeRows nodes={nodes.nodes ?? []} />
          </section>
        </DashboardSectionBoundary>
      ) : null}
      {hasInstances ? (
        <DashboardSectionBoundary name="异常实例">
          <section className={styles.section}>
            <SectionHeader routeLabel="查看实例" title="实例关注事项" route="/admin/instances" />
            <InstanceRows instances={instances.inventory?.items ?? []} />
          </section>
        </DashboardSectionBoundary>
      ) : null}
      {(!queue.error && queue.queue) || (!logs.error && logs.logs) ? (
        <div className={styles.secondaryGrid}>
          {!queue.error && queue.queue ? (
            <DashboardSectionBoundary name="部署队列">
              <section className={styles.section}>
                <SectionHeader routeLabel="查看队列" title="最近部署任务" route="/admin/queue" />
                <QueueRows tasks={queue.queue.items} />
              </section>
            </DashboardSectionBoundary>
          ) : null}
          {!logs.error && logs.logs ? (
            <DashboardSectionBoundary name="错误日志">
              <section className={styles.section}>
                <SectionHeader routeLabel="查看日志" title="最近错误日志" route="/admin/logs?level=Error" />
                <ErrorRows logs={logs.logs.items} />
              </section>
            </DashboardSectionBoundary>
          ) : null}
        </div>
      ) : null}
    </PageShell>
  )
}
