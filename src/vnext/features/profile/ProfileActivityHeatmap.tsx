import { useMemo, useState } from 'react'
import { SectionHeader, SegmentedControl, segmentedItemClassName } from '../../shared'
import { ActivityCells } from '../../shared/ActivityCells'
import { useMediaQuery } from '../../shared/useMediaQuery'
import layout from './UserProfilePage.module.css'
import styles from './ProfileActivityHeatmap.module.css'
import type { UserActivityPoint } from './api/userProfileApi'
import { buildHeatmapCells, type HeatmapCell } from './profileDomain'

const calendarDate = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', timeZone: 'UTC' })
const shortWeeks = 14

function activityLabel({ date, point }: HeatmapCell) {
  if (!date) return undefined
  const label = calendarDate.format(new Date(date + 'T00:00:00Z'))
  if (!point?.total) return label + ' · 无公开活动'
  const details = [
    point.ctf && 'CTF ' + point.ctf,
    point.training && '培训 ' + point.training,
    point.theory && '理论 ' + point.theory,
    point.awdp && 'AWDP ' + point.awdp,
    point.penetration && '渗透 ' + point.penetration,
  ].filter(Boolean)
  return [label, '共 ' + point.total + ' 项', ...details].join(' · ')
}

function ActivityCalendar({ cells, label }: { cells: HeatmapCell[]; label: string }) {
  const days = cells.filter((cell) => cell.point?.total)
  const total = days.reduce((sum, cell) => sum + (cell.point?.total ?? 0), 0)
  const months = cells.filter((_, i) => i % 7 === 0).map((cell) => cell.date?.slice(5, 7))
  const annual = months.length > 20
  return (
    <>
      <div className={styles.months} data-annual={annual || undefined} aria-hidden>
        {months.map((month, i) => (
          <span className={styles.month} key={i} data-even={month && Number(month) % 2 === 0 || undefined}>
            {month && month !== months[i - 1] && i < months.length - (annual ? 3 : 1) &&
              (i > 1 || months[i + 2] === month) ? Number(month) + '月' : ''}
          </span>
        ))}
      </div>
      <ActivityCells
        cells={cells.map(cell => ({ key: cell.key, level: cell.level, label: activityLabel(cell) }))}
        label={label + '活动热力图，左右方向键切换周，上下方向键切换日期'}
        summary={`活跃 ${days.length} 天 · ${total} 项活动`}
      />
    </>
  )
}

export function ProfileActivityHeatmap({
  points, from, to, loading, failed,
}: {
  points?: UserActivityPoint[]
  from: string
  to: string
  loading: boolean
  failed: boolean
}) {
  const year = useMemo(() => buildHeatmapCells(points ?? [], from, to), [points, from, to])
  const compact = useMediaQuery('(max-width: 620px)')
  const [expanded, setExpanded] = useState(false)
  const short = compact && !expanded
  const label = short ? '近 ' + shortWeeks + ' 周' : '近一年'
  return (
    <section>
      <SectionHeader title="学习与解题活跃度" actions={
        compact ? (
          <SegmentedControl aria-label="活动时间范围" activeKey={expanded} size="sm" role="group">
            <button type="button" aria-pressed={!expanded} className={segmentedItemClassName} onClick={() => setExpanded(false)}>近 {shortWeeks} 周</button>
            <button type="button" aria-pressed={expanded} className={segmentedItemClassName} onClick={() => setExpanded(true)}>近一年</button>
          </SegmentedControl>
        ) : <span className={styles.range}>{label}</span>
      } />
      {loading ? (
        <p className={layout.panelStatus} role="status">正在汇总公开活动…</p>
      ) : failed ? (
        <p className={layout.panelStatus} role="status">活动记录暂时无法读取。</p>
      ) : !points?.some(point => point.total) ? (
        <p className={layout.panelStatus} role="status">这段时间还没有公开活动。</p>
      ) : (
        <ActivityCalendar cells={short ? year.slice(-shortWeeks * 7) : year} label={label} key={label} />
      )}
    </section>
  )
}
