import { useLayoutEffect, useMemo, useState } from 'react'
import { DataState, SectionHeader } from '../../shared'
import { ActivityCells } from '../../shared/ActivityCells'
import type { UserActivityPoint } from '../profile/api/userProfileApi'
import { buildFootprint, footprintRange, footprintWeeksFor, FOOTPRINT_MIN_WEEKS, FOOTPRINT_WEEKDAYS } from './footprint'
import { useHomeActivity } from './homeApi'
import styles from './HomeFootprint.module.css'

/** 观察元素内容宽度；首帧在绘制前测量，避免周数跳变。 */
function useElementWidth<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    if (!element) return undefined
    setWidth(element.clientWidth)
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [setElement, width] as const
}

/** GitHub 式学习足迹：方格与 GitHub 相近大小，按周排列，上方月份、左侧星期、右下图例。 */
function ActivityCalendar({ points, weeks }: { points: UserActivityPoint[]; weeks: number }) {
  const { cells, monthLabels, activeDays } = useMemo(() => buildFootprint(points, weeks), [points, weeks])

  return (
    <div className={styles.calendar}>
      <div aria-hidden="true" className={styles.calendarMonths}>
        {monthLabels.map((label, week) => (
          <span className={styles.month} key={week}>
            {label}
          </span>
        ))}
      </div>
      <div aria-hidden="true" className={styles.calendarWeekdays}>
        {FOOTPRINT_WEEKDAYS.map((label, day) => (
          <span key={day}>{label}</span>
        ))}
      </div>
      <ActivityCells
        cells={cells.map((cell) => ({
          ...cell,
          label: cell.future ? undefined : cell.key + ' · ' + cell.total + ' 项活动',
        }))}
        className={styles.activityGrid}
        label={`最近 ${weeks} 周的学习足迹，共 ${activeDays} 天有记录`}
        summary={`最近 ${weeks} 周 · 活跃 ${activeDays} 天`}
      />
    </div>
  )
}

/** 按可用宽度决定显示的周数，图例随之变化。 */
export function HomeFootprint({ userId }: { userId?: string }) {
  const range = useMemo(() => footprintRange(), [])
  const activity = useHomeActivity(userId, range.from, range.to)
  const [bodyRef, width] = useElementWidth<HTMLDivElement>()
  const weeks = width ? footprintWeeksFor(width) : FOOTPRINT_MIN_WEEKS

  return (
    <section className={styles.activityCard}>
      <SectionHeader route="/users/me" routeLabel="个人档案" title="学习足迹" />
      <div className={styles.activityBody} ref={bodyRef}>
        {activity.data ? (
          <ActivityCalendar points={activity.data} weeks={weeks} />
        ) : activity.error ? (
          <DataState error={activity.error} title="学习记录加载失败" />
        ) : (
          <DataState loading title="学习记录加载中" />
        )}
      </div>
    </section>
  )
}
