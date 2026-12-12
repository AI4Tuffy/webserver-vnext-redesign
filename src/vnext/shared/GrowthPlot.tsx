import { type PointerEvent, useMemo, useState } from 'react'
import styles from './GrowthPlot.module.css'
import { buildTrendGeometry, type TrendSample } from './chartGeometry'

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const shortDate = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', timeZone: 'UTC' })
const day = (date: string) => new Date(date + 'T00:00:00Z')

export function GrowthPlot({
  trend,
  metric = '累计个人解题',
  timeline = false,
}: {
  trend: TrendSample[]
  metric?: string
  timeline?: boolean
}) {
  const geometry = useMemo(() => buildTrendGeometry(trend), [trend])
  const [cursor, setCursor] = useState<number | null>(null)
  const last = trend.length - 1
  const index = cursor === null ? last : Math.min(last, cursor)
  const active = geometry.points[index]
  const curve = useMemo(() => {
    if (!timeline) return ''
    return geometry.points
      .map(({ x, y }, i, points) => {
        if (!i) return 'M ' + x + ' ' + y
        const previous = points[i - 1]
        const middle = (previous.x + x) / 2
        return `C ${middle.toFixed(2)} ${previous.y.toFixed(2)},${middle.toFixed(2)} ${y.toFixed(2)},${x.toFixed(2)} ${y.toFixed(2)}`
      })
      .join(' ')
  }, [geometry, timeline])
  function inspect(event: PointerEvent<SVGSVGElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    if (width <= 0) return
    const ratio = Math.max(0, Math.min(1, (event.clientX - left) / width))
    setCursor(Math.round(ratio * last))
  }
  if (!active) return null
  const reading = dateFormat.format(day(active.point.date))
  return (
    <div className={styles.trendLayout} data-timeline={timeline || undefined}>
      <div className={styles.plot}>
        <div className={styles.scale} aria-hidden>
          <span>{geometry.ceiling}</span>
          <span>{geometry.ceiling / 2}</span>
          <span>0</span>
        </div>
        <svg
          aria-label={`${metric}趋势，当前 ${reading} 共 ${active.point.cumulativeSolved} 题`}
          aria-keyshortcuts="ArrowLeft ArrowRight Home End PageUp PageDown"
          className={styles.trendChart}
          role="img"
          tabIndex={0}
          viewBox="0 0 720 220"
          onPointerDown={inspect}
          onPointerMove={inspect}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse' && !event.currentTarget.matches(':focus-visible')) setCursor(null)
          }}
          onKeyDown={(event) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return
            const targets: Record<string, number> = {
              ArrowLeft: index - 1, ArrowRight: index + 1, PageUp: index - 7, PageDown: index + 7, Home: 0, End: last,
            }
            const target = targets[event.key]
            if (!Number.isFinite(target)) return
            event.preventDefault()
            setCursor(Math.max(0, Math.min(last, target)))
          }}
        >
          {[16, 61, 106, 151, 196].map((y) => (
            <line className={styles.trendGrid} key={y} x1="0" x2="720" y1={y} y2={y} />
          ))}
          <g className={styles.track}>
            {timeline ? (
              <>
                <path className={styles.trendArea} d={curve + ' L ' + geometry.points[last].x + ' 196 L 0 196 Z'} />
                <path className={styles.trendLine} d={curve} />
              </>
            ) : (
              <>
                <polygon className={styles.trendArea} points={geometry.area} />
                <polyline className={styles.trendLine} points={geometry.line} />
              </>
            )}
          </g>
          <line className={styles.trendCursor} x1={active.x} x2={active.x} y1="16" y2="196" />
          <circle className={styles.trendDot} cx={active.x} cy={active.y} r="5" />
        </svg>
        {timeline && (
          <div className={styles.axisDates} aria-hidden="true">
            <span>{shortDate.format(day(trend[0].date))}</span>
            {trend[0].date.slice(0, 7) !== trend[last].date.slice(0, 7) && <span>{shortDate.format(day(trend[last].date))}</span>}
          </div>
        )}
      </div>
      <div className={styles.trendReading} aria-live="polite">
        <span>{reading}</span>
        <strong className={styles.count}>{active.point.cumulativeSolved}</strong>
        <small>{metric}</small>
        <span className={styles.delta}>当日新增 {active.point.delta}</span>
      </div>
    </div>
  )
}
