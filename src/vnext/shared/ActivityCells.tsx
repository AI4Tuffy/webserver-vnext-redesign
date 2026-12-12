import { type ReactNode, useRef, useState } from 'react'
import styles from './ActivityCells.module.css'

interface Cell {
  key: string
  level: number
  label?: string
}

const jumps: Record<string, number> = { ArrowRight: 7, ArrowLeft: -7, ArrowUp: -1, ArrowDown: 1 }

/** 整年只占一个制表位。左右跨周、上下逐日，触屏与键盘都能读取每一天的说明。 */
export function ActivityCells({
  cells, label, summary, className,
}: {
  cells: Cell[]
  label: string
  summary: ReactNode
  className?: string
}) {
  const group = useRef<HTMLDivElement>(null)
  const [cursor, setCursor] = useState<string>()
  const [selected, setSelected] = useState<string>()
  const [hover, setHover] = useState<string>()
  const start = cells.findIndex((cell) => cell.label)
  const end = cells.findLastIndex((cell) => cell.label)
  const active = cells.findIndex((cell) => cell.label && cell.key === cursor)
  const detail = cells.find((cell) => cell.key === (hover ?? selected))?.label
  return (
    <div className={className}>
      <div
        aria-label={label}
        className={styles.grid}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget)) return
          setSelected(undefined)
          setHover(undefined)
        }}
        onPointerLeave={() => setHover(undefined)}
        ref={group}
        role="group"
      >
        {cells.map((cell, index) => cell.label ? (
          <button
            aria-label={cell.label}
            className={styles.day}
            data-level={cell.level}
            data-active={cell.key === (hover ?? selected) || undefined}
            key={cell.key}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              setSelected(cell.key)
            }}
            onFocus={() => {
              setCursor(cell.key)
              setSelected(cell.key)
              setHover(undefined)
            }}
            onKeyDown={(event) => {
              if (event.altKey || event.ctrlKey || event.metaKey) return
              if (event.key === 'Escape') {
                setSelected(undefined)
                setHover(undefined)
                return
              }
              const target = event.key === 'Home' ? start : event.key === 'End' ? end : index + jumps[event.key]
              if (!Number.isFinite(target)) return
              event.preventDefault()
              const next = Math.min(end, Math.max(start, target))
              const button = group.current?.children[next]
              if (button instanceof HTMLButtonElement) button.focus()
            }}
            onPointerEnter={() => setHover(cell.key)}
            tabIndex={index === (active >= 0 ? active : end) ? 0 : -1}
            type="button"
          />
        ) : <span aria-hidden key={cell.key} />)}
      </div>
      <div className={styles.footer}>
        <span>{detail ?? summary}</span>
        <span className={styles.legend} aria-hidden>
          少
          {[0, 1, 2, 3, 4].map((level) => <i className={styles.day} data-level={level} key={level} />)}
          多
        </span>
      </div>
    </div>
  )
}
