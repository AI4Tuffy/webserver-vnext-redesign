import { ArrowUpRight } from 'lucide-react'
import { type ReactNode } from 'react'
import { Link } from 'react-router'
import { LineStamp, SectionHeader } from '../../shared'
import { DistributionBar, type ProgressCount } from '../../shared/ProgressFigures'
import type { PracticeStats } from './practiceStats'
import { practiceDifficultyLevels } from './usePracticeCatalog'
import styles from './PracticeDistributions.module.css'

const difficulties = practiceDifficultyLevels.flatMap((level) => level.values)
function difficultyOrder(label: string) {
  const index = difficulties.indexOf(label)
  return index < 0 ? difficulties.length : index
}

type Entry = [string, ProgressCount]

function segmentText({ solved, pending, total }: ProgressCount) {
  return '已完成 ' + solved + '，尝试中 ' + pending + '，未提交 ' + (total - pending - solved)
}

function EntryLink({ entry, filter, className, children }: {
  entry: Entry
  filter: 'category' | 'difficulty'
  className: string
  children: ReactNode
}) {
  const [label, count] = entry
  if (label === '未分类' || label === '未标注') return <div className={className}>{children}</div>
  const ratio = `${count.solved} / ${count.total}`
  return (
    <Link
      aria-label={filter === 'category' ? `${label} ${ratio}` : `${ratio} ${label}`}
      aria-description={`查看 ${label} 题目，${segmentText(count)}`}
      className={className}
      title={label + ' · ' + segmentText(count)}
      to={`/practice?${new URLSearchParams({ [filter]: label })}`}
    >
      {children}
    </Link>
  )
}

function Bar({ entry: [label, count], max, vertical }: { entry: Entry; max: number; vertical?: boolean }) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemax={count.total}
      aria-valuemin={0}
      aria-valuenow={count.solved}
      aria-valuetext={segmentText(count)}
      className={vertical ? styles.column : styles.line}
    >
      <DistributionBar count={count} max={max} vertical={vertical} />
    </span>
  )
}

function Ratio({ item }: { item: ProgressCount }) {
  return <span className={styles.ratio}> <strong>{item.solved}</strong> / {item.total} </span>
}

export function CategoryProgress({ stats }: { stats: PracticeStats }) {
  const entries = [...stats.byCategory.entries()]
  const max = Math.max(1, ...entries.map(([, count]) => count.total))
  return (
    <section aria-label="分类进度" className={styles.part}>
      <SectionHeader title="分类进度" actions={<span className={styles.caption}>已完成 / 题数</span>} />
      <ul className={styles.list}>
        {entries.map((entry) => (
          <li key={entry[0]} className={styles.row}>
            <EntryLink entry={entry} filter="category" className={styles.category}>
              <LineStamp category={entry[0]} size="sm" className={styles.icon} />
              <span className={styles.name}>{entry[0]}</span>
              <Bar entry={entry} max={max} />
              <Ratio item={entry[1]} />
              {entry[0] !== '未分类' && <ArrowUpRight aria-hidden className={styles.arrow} size={16} />}
            </EntryLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DifficultyDistribution({ stats }: { stats: PracticeStats }) {
  const entries = [...stats.byDifficulty.entries()].sort(([a], [b]) => difficultyOrder(a) - difficultyOrder(b))
  const max = Math.max(1, ...entries.map(([, count]) => count.total))
  return (
    <section aria-label="难度分布" className={styles.part}>
      <SectionHeader title="难度分布" actions={<span className={styles.caption}>已完成 / 题数</span>} />
      <ul className={styles.plot}>
        {entries.map((entry) => (
          <li className={styles.bucket} key={entry[0]}>
            <EntryLink entry={entry} filter="difficulty" className={styles.level}>
              <Ratio item={entry[1]} />
              <Bar entry={entry} max={max} vertical />
              <span className={styles.levelName}>{entry[0]}</span>
            </EntryLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
