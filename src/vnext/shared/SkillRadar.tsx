import type { PointerEvent } from 'react'
import styles from './SkillRadar.module.css'
import { radarGrid, radarPoint, radarPolygon, RADAR_RADIUS } from './chartGeometry'

type Axis = { id: string; label: string; radarValue: number }

export function SkillRadar({
  axes,
  label,
  activeId,
  onInspect,
}: {
  axes: Axis[]
  label: string
  activeId: string | null
  onInspect?: (id: string) => void
}) {
  if (!axes.length) return null
  function inspect(event: PointerEvent<SVGSVGElement>) {
    if (!onInspect) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2
    const y = event.clientY - box.top - box.height / 2
    if (Math.hypot(x, y) < box.width * 0.04) return
    const angle = Math.atan2(x, -y)
    const index = (Math.round((angle * axes.length) / (2 * Math.PI)) + axes.length) % axes.length
    if (axes[index].id !== activeId) onInspect(axes[index].id)
  }
  const current = axes.findIndex((axis) => axis.id === activeId)
  return (
    <svg
      aria-label={label}
      aria-keyshortcuts={onInspect ? 'ArrowLeft ArrowRight Home End' : undefined}
      className={styles.radar}
      role="img"
      tabIndex={onInspect ? 0 : undefined}
      viewBox="0 0 240 240"
      onPointerDown={inspect}
      onPointerMove={inspect}
      onKeyDown={
        onInspect &&
        ((event) => {
          if (!axes.length || event.altKey || event.metaKey || event.ctrlKey) return
          const index = event.key === 'Home' ? 0 : event.key === 'End' ? axes.length - 1
            : event.key === 'ArrowLeft' ? (Math.max(0, current) - 1 + axes.length) % axes.length
            : event.key === 'ArrowRight' ? (current + 1) % axes.length : null
          if (index === null) return
          event.preventDefault()
          onInspect(axes[index].id)
        })
      }
    >
      {[22, 43, 64, RADAR_RADIUS].map((radius) => (
        <polygon className={styles.radarGrid} key={radius} points={radarGrid(axes.length, radius)} />
      ))}
      {axes.map((axis, index) => {
        const spoke = radarPoint(index, axes.length, RADAR_RADIUS)
        const text = radarPoint(index, axes.length, 108)
        return (
          <g className={styles.axisGroup} data-active={activeId === axis.id || undefined} key={axis.id}>
            <line className={styles.radarAxis} x1="120" x2={spoke.x} y1="120" y2={spoke.y} />
            <text className={styles.radarLabel} textAnchor="middle" x={text.x} y={text.y + 4}>
              {axis.label}
            </text>
          </g>
        )
      })}
      <polygon className={styles.radarValue} points={radarPolygon(axes)} />
      <g className={styles.points}>
        {axes.map((axis, i) => {
          const point = radarPoint(i, axes.length, RADAR_RADIUS * axis.radarValue / 100)
          return axis.radarValue || i === current ? (
            <circle
              className={styles.point}
              data-active={i === current || undefined}
              key={axis.id}
              cx={point.x}
              cy={point.y}
              r={i === current ? 4.1 : 2.25}
            />
          ) : null
        })}
      </g>
    </svg>
  )
}
