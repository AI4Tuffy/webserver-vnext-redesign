import { RefreshCw } from 'lucide-react'
import { ActionButton } from '../../../shared/Interaction'
import { SegmentedControl, segmentedItemClassName } from '../../../shared/SegmentedControl'
import type { NodeSummary } from '../api'
import { MetricItem, MetricStrip } from '../shared/AdminWorkbench'
import { NodeHistoryChart } from './NodeHistoryChart'
import styles from './NodeTelemetryPanel.module.css'
import { liveTelemetryNodes, telemetrySample } from './nodeTelemetry'
import { useNodeMetricHistory } from './useNodeMetricHistory'

const historyRanges = [
  ['1h', '1 小时'],
  ['24h', '24 小时'],
  ['7d', '7 天'],
] as const

function CurrentLoad({ nodes }: { nodes: NodeSummary[] }) {
  const now = Date.now()
  const current = telemetrySample(nodes, now)
  const live = liveTelemetryNodes(nodes, now)
  const dockerUsed = nodes.reduce((sum, node) => sum + node.allocatedContainers + node.reservedContainers, 0)
  const dockerMax = nodes.reduce((sum, node) => sum + node.maxContainers, 0)
  const vmUsed = nodes.reduce((sum, node) => sum + node.allocatedVms + node.reservedVms, 0)
  const vmMax = nodes.reduce((sum, node) => sum + node.maxVms, 0)
  const sample = current ? (nodes.length > 1 ? `${live.length} 个节点平均` : '最近心跳') : '暂无读数'
  return (
    <MetricStrip>
      <MetricItem label="CPU 使用率" value={current ? `${current.cpu.toFixed(1)}%` : '—'} detail={sample} />
      <MetricItem label="内存使用率" value={current ? `${current.memory.toFixed(1)}%` : '—'} detail={sample} />
      <MetricItem label="Docker 槽位" value={`${dockerUsed} / ${dockerMax}`} detail="已分配与已预留" />
      <MetricItem label="VM 槽位" value={`${vmUsed} / ${vmMax}`} detail="已分配与已预留" />
    </MetricStrip>
  )
}

export function NodeTelemetryPanel({
  nodes,
  loading = false,
  failed = false,
  nodeId,
}: {
  nodes: NodeSummary[]
  loading?: boolean
  failed?: boolean
  nodeId?: string
}) {
  const history = useNodeMetricHistory(nodeId)
  const hasSamples = history.data?.points.some((point) => point.cpuLoad !== null || point.memoryLoad !== null)

  return (
    <section aria-label="节点实时监控" aria-busy={loading} className={styles.telemetry}>
      {!failed && !loading && nodes.length > 0 ? <CurrentLoad nodes={nodes} /> : null}
      <article className={styles.trend}>
        <header className={styles.trendHeader}>
          <h2 className={styles.trendTitle}>负载趋势</h2>
          {hasSamples && !history.error ? (
            <div className={styles.legend}>
              <span className={styles.cpu}>CPU</span>
              <span className={styles.memory}>内存</span>
            </div>
          ) : null}
          <div className={styles.rangeControls}>
            <SegmentedControl activeKey={history.range} aria-label="历史时间范围" role="group" size="sm">
              {historyRanges.map(([range, label]) => (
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
            <ActionButton
              aria-label="刷新趋势"
              className={styles.refreshHistory}
              icon={<RefreshCw aria-hidden="true" size={16} />}
              loading={history.isValidating}
              onClick={() => history.mutate()}
              title="刷新趋势"
              tone="ghost"
              type="button"
            />
          </div>
        </header>
        {history.error ? (
          <p className={styles.historyError} role="alert">
            历史负载读取失败，请重试。
          </p>
        ) : history.isLoading ? (
          <p className={styles.emptyHistory} role="status">
            正在加载历史负载…
          </p>
        ) : hasSamples && history.data ? (
          <NodeHistoryChart key={JSON.stringify([nodeId, history.range])} history={history.data} />
        ) : (
          <p className={styles.emptyHistory}>该时段暂无记录</p>
        )}
      </article>
    </section>
  )
}
