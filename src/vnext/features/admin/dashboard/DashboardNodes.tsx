import {
  HairlineList,
  HairlineItem,
  InlineFeedback,
  ResourceMeter,
  SectionHeader,
  SegmentedControl,
  segmentedItemClassName,
  StatusBadge,
  SurfaceCard,
} from '../../../shared'
import type { NodeSummary } from '../api'
import { NodeHistoryChart } from '../nodes/NodeHistoryChart'
import { liveTelemetryNodes, telemetrySample } from '../nodes/nodeTelemetry'
import { formatHeartbeat, nodeStatusMeta } from '../nodes/useAdminNodes'
import styles from './AdminDashboardPage.module.css'
import { DashboardSectionBoundary } from './DashboardSectionBoundary'
import type { useAdminDashboard } from './useAdminDashboard'

type Dashboard = ReturnType<typeof useAdminDashboard>
const ranges = [
  ['1h', '1 小时'],
  ['24h', '24 小时'],
  ['7d', '7 天'],
] as const
const percent = (value: number | undefined) => (value === undefined ? '—' : `${value.toFixed(1)}%`)

function Trend({ history, nodes }: { history: Dashboard['history']; nodes: NodeSummary[] }) {
  const current = telemetrySample(nodes)
  return (
    <SurfaceCard aria-label="节点实时监控" className={styles.trend}>
      <SectionHeader
        title="负载趋势"
        actions={
          <SegmentedControl aria-label="历史时间范围" activeKey={history.range} role="group" size="sm">
            {ranges.map(([range, label]) => (
              <button
                key={range}
                aria-label={`近 ${label}`}
                aria-pressed={history.range === range}
                className={segmentedItemClassName}
                onClick={() => history.setRange(range)}
                type="button"
              >
                {label}
              </button>
            ))}
          </SegmentedControl>
        }
      />
      <div className={styles.legend}>
        <span className={styles.cpu}>CPU {percent(current?.cpu)}</span>
        <span className={styles.memory}>内存 {percent(current?.memory)}</span>
        {current && <span className={styles.average}>{liveTelemetryNodes(nodes).length} 个节点实时平均</span>}
      </div>
      {history.error ? (
        <InlineFeedback tone="danger">历史负载读取失败，请刷新概览重试。</InlineFeedback>
      ) : history.isLoading ? (
        <p className={styles.empty} role="status">
          正在读取历史负载…
        </p>
      ) : history.data?.points.some((point) => point.cpuLoad !== null || point.memoryLoad !== null) ? (
        <NodeHistoryChart key={history.range} history={history.data} />
      ) : (
        <p className={styles.empty}>该时段暂无负载记录</p>
      )}
    </SurfaceCard>
  )
}

function NodeList({ nodes, metrics }: { nodes: NodeSummary[]; metrics: Dashboard['metrics'] }) {
  if (!nodes.length) return <p className={styles.empty}>暂无注册节点</p>
  const live = new Set(liveTelemetryNodes(nodes))
  return (
    <>
      <div className={styles.capacity}>
        <ResourceMeter label="Docker 槽位" {...metrics.docker} />
        <ResourceMeter label="VM 槽位" {...metrics.vm} />
      </div>
      <HairlineList dimSiblings={false}>
        {nodes.slice(0, 6).map((node) => {
          const status = nodeStatusMeta(node.status)
          const fresh = live.has(node)
          return (
            <HairlineItem key={node.id} to={`/admin/nodes/${encodeURIComponent(node.id)}`}>
              <div className={styles.node}>
                <div className={styles.identity}>
                  <span className={styles.title}>{node.name}</span>
                  <span className={styles.meta}>
                    {node.hostAddress} · 心跳 {formatHeartbeat(node.lastHeartbeat)}
                  </span>
                </div>
                <div className={styles.reading}>
                  CPU {percent(fresh ? node.cpuLoad * 100 : undefined)}
                  <span className={styles.meta}>内存 {percent(fresh ? node.memoryLoad * 100 : undefined)}</span>
                </div>
                <div className={styles.reading}>
                  Docker {node.allocatedContainers + node.reservedContainers}/{node.maxContainers}
                  <span className={styles.meta}>
                    VM {node.allocatedVms + node.reservedVms}/{node.maxVms}
                  </span>
                </div>
                <StatusBadge className={styles.status} tone={status.tone}>
                  {status.label}
                </StatusBadge>
              </div>
            </HairlineItem>
          )
        })}
      </HairlineList>
    </>
  )
}

export function DashboardNodes({ dashboard }: { dashboard: Dashboard }) {
  const { nodes, history } = dashboard
  return (
    <div className={styles.column}>
      <DashboardSectionBoundary name="负载趋势">
        <Trend history={history} nodes={nodes.error ? [] : (nodes.nodes ?? [])} />
      </DashboardSectionBoundary>
      <DashboardSectionBoundary name="节点容量">
        <section>
          <SectionHeader title="节点负载与容量" route="/admin/nodes" routeLabel="管理节点" />
          {nodes.error ? (
            <InlineFeedback tone="danger">节点读取失败，请刷新概览重试。</InlineFeedback>
          ) : nodes.isLoading ? (
            <p className={styles.empty} role="status">
              正在读取节点…
            </p>
          ) : (
            <NodeList nodes={nodes.nodes ?? []} metrics={dashboard.metrics} />
          )}
        </section>
      </DashboardSectionBoundary>
    </div>
  )
}
