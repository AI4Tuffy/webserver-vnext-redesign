import { useArtId } from './art/artIds'
import styles from './ProgressFigures.module.css'

const paper = 'var(--yn-progress-paper, var(--yn-color-canvas))'
const blank = 'var(--yn-progress-blank, var(--yn-color-border-strong))'
const filled = 'var(--yn-progress-ink, var(--yn-color-text))'
const accent = 'var(--yn-color-signal)'

function graduations(count: number, radius: number, start: number, span: number) {
  return Array.from({ length: count }, (_, i) => {
    const t = (start + span * i / count) * Math.PI / 180
    const at = (r: number) => (r * Math.sin(t)).toFixed(1) + ' ' + (-r * Math.cos(t)).toFixed(1)
    return 'M' + at(radius) + 'L' + at(radius - (i % 5 ? 4 : 8))
  }).join('')
}

const dialMarks = graduations(60, 59, 0, 360)
const scaleMarks = graduations(51, 51, -112, 224 * 51 / 50)

export function CompletionWheel({ total, solved }: { total: number; solved: number }) {
  const ratio = total ? solved / total : 0
  return (
    <svg aria-hidden="true" viewBox="-62 -62 124 124" focusable="false" className={styles.figure}>
      <g fill="none">
        <path d={dialMarks} stroke={filled} strokeWidth="1.2" />
        <circle r="40" stroke={blank} strokeWidth="17" />
        <circle
          r="40" stroke={filled} strokeWidth="17" pathLength="100" transform="rotate(-90)"
          strokeDasharray={ratio * 100 + ' 100'} className={styles.arc}
        />
        {total > 1 && total <= 48 && Array.from({ length: total }, (_, i) => (
          <path d="M0-49V-31" key={i} stroke={paper} strokeWidth="2" transform={'rotate(' + (360 * i / total) + ')'} />
        ))}
      </g>
      <circle r="28" stroke={filled} strokeWidth=".8" fill={paper} />
      <text y="6" textAnchor="middle" className={styles.percent}>{Math.round(ratio * 100)}%</text>
    </svg>
  )
}

export function AccuracyGauge({ percent }: { percent: number | null }) {
  return (
    <svg aria-hidden="true" viewBox="-62 -62 124 124" focusable="false" className={styles.figure}>
      <path d="M-54 27A59 59 0 1 1 54 27L44 42H-44Z" fill={blank} />
      <path d="M-54 22A58 58 0 1 1 54 22L44 36H-44Z" stroke={filled} strokeWidth="2" fill={paper} />
      <path d={scaleMarks} fill="none" stroke={filled} strokeWidth="1.7" />
      <path d="M-37 15A40 40 0 1 1 37 15" stroke={blank} fill="none" strokeWidth="6" />
      {percent !== null && (
        <>
          <path d="M-37 15A40 40 0 1 1 37 15" stroke={accent} fill="none" strokeWidth="6" pathLength="100" strokeDasharray={percent + ' 100'} className={styles.arc} />
          <g className={styles.needle} transform={'rotate(' + (percent * 2.24 - 112) + ')'}>
            <path d="M0-45L4 14H-4Z" fill={filled} />
          </g>
        </>
      )}
      <circle r="7" fill={filled} />
      <circle r="2" fill={paper} />
      <path d="M-17 25H17" stroke={filled} strokeWidth="3.5" strokeDasharray="2 2" />
    </svg>
  )
}

/** 一册对应一个方向，方向过多时以书脊总宽度表示比例。 */
export function CoverageShelf({ categories }: { categories: ProgressCount[] }) {
  const id = useArtId('shelf')
  const total = categories.length
  const seen = categories.filter(({ solved, pending }) => solved + pending > 0).length
  const count = Math.min(total, 16)
  const width = Math.min(20, 102 / (count || 1))
  const occupied = total ? (seen / total) * count : 0
  return (
    <svg aria-hidden="true" viewBox="0 0 124 124" focusable="false" className={styles.figure}>
      <Hatch id={id} />
      <path d="M4 100H120V105H4Z" fill={filled} />
      <g className={styles.shelf}>
        {Array.from({ length: count }, (_, i) => {
          const height = [68, 83, 76, 55, 72, 66, 77][i % 7]
          const x = (124 - count * width) / 2 + i * width
          const category = categories[i]
          const tried = category.solved > 0 || category.pending > 0
          const coverage = total > count ? Math.max(0, Math.min(1, occupied - i)) : Number(tried)
          const color = total <= count && !category.solved ? 'url(#' + id + ')' : filled
          return (
            <g key={i} transform={'translate(' + x + ' ' + (98 - height) + ')'}>
              <rect width={width - 1.5} height={height} rx="1" fill={blank} />
              <rect width={coverage * (width - 1.5)} height={height} rx="1" fill={color} />
              <path d={'M0 8h' + (width - 1.5) + 'M0 12h' + (width - 1.5) + 'M0 ' + (height - 9) + 'h' + (width - 1.5)} stroke={paper} strokeWidth="2" />
            </g>
          )
        })}
      </g>
    </svg>
  )
}

export interface ProgressCount {
  solved: number
  pending: number
  total: number
}

function Hatch({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
        <rect width="6" height="6" fill={accent} />
        <path d="M2 0V6" stroke={paper} strokeWidth="1.6" />
      </pattern>
    </defs>
  )
}

/** 横向和纵向共用同一数量轴。未解出的提交采用斜线，避免仅靠颜色区分。 */
export function DistributionBar({ count, max, vertical = false }: {
  count: ProgressCount
  max: number
  vertical?: boolean
}) {
  const id = useArtId('in-progress')
  const scale = 100 / Math.max(1, max)
  const { solved, pending, total } = count
  return (
    <svg className={styles.bar} aria-hidden="true" focusable="false" data-axis={vertical ? 'y' : 'x'}>
      <Hatch id={id} />
      <g className={styles.stack}>
        {[{ size: total, ink: blank }, { size: pending ? solved + pending : 0, ink: 'url(#' + id + ')' }, { size: solved, ink: filled }].map(({ size, ink }) => size > 0 && (
          <rect
            key={ink}
            fill={ink}
            width={vertical ? '100%' : size * scale + '%'}
            y={vertical ? 100 - size * scale + '%' : 0}
            height={vertical ? size * scale + '%' : '100%'}
          />
        ))}
        {max <= 12 && Array.from({ length: Math.max(0, total - 1) }, (_, i) => (
          <rect
            fill={paper} key={i}
            x={vertical ? 0 : (i + 1) * scale + '%'}
            y={vertical ? 100 - (i + 1) * scale + '%' : 0}
            width={vertical ? '100%' : 2}
            height={vertical ? 2 : '100%'}
          />
        ))}
      </g>
    </svg>
  )
}
