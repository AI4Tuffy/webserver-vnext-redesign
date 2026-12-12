import { ArrowUpRight, Check } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { HairlineItem, LineSpot, LineStamp } from '../../shared'
import { stampSubject } from '../../shared/art/LineStamp'
import type { ExerciseInfoDto } from './api/practiceApi'
import { practiceTags } from './practiceTags'
import { practiceDifficultyLevels } from './usePracticeCatalog'
import styles from './PracticeEntry.module.css'

function knowledgeTags(exercise: ExerciseInfoDto) {
  const tags = practiceTags(exercise.tags)
  if (exercise.type === 'DynamicContainer' && !tags.includes('动态环境')) tags.push('动态环境')
  return tags.slice(0, 3)
}

export function PracticeEntry({ exercise, grid }: { exercise: ExerciseInfoDto; grid: boolean }) {
  const level = practiceDifficultyLevels.find(({ values }) => values.includes(exercise.difficulty ?? ''))
  const difficulty = level?.label ?? exercise.difficulty
  const to = `/practice/challenge/${exercise.id}`
  const solvers = exercise.acceptedCount > 0 ? `${exercise.acceptedCount.toLocaleString('zh-CN')} 人解出` : '暂无人解出'
  const rate = exercise.submissionCount > 0 ? `通过率 ${Math.round(exercise.acceptedCount / exercise.submissionCount * 100)}%` : null
  const status = exercise.solved ? (
    <span className={styles.completed}><Check aria-hidden size={15} />已完成</span>
  ) : (
    <ArrowUpRight aria-hidden className={styles.arrow} size={16} />
  )

  if (!grid) {
    return (
      <HairlineItem className={styles.entry} layout="position" to={to}>
        <div className={styles.row}>
          <h2 className={styles.rowTitle}>
            <LineSpot className={styles.rowMark} icon={stampSubject(exercise.category).mark} />
            {exercise.title}
          </h2>
          <span className={styles.rowMeta}>{[exercise.category, difficulty].filter(Boolean).join(' · ')}</span>
          <span className={styles.rowStats}>{[solvers, rate].filter(Boolean).join(' · ')}</span>
          <span className={styles.rowStatus}>{status}</span>
        </div>
      </HairlineItem>
    )
  }

  const tags = knowledgeTags(exercise)
  return (
    <motion.li className={styles.entry} layout="position">
      <Link className={styles.entryLink} to={to}>
        <div className={styles.entryHeader}>
          <LineStamp category={exercise.category} size="sm" />
          <div className={styles.entryMeta}>
            {exercise.category && <span>{exercise.category}</span>}
            {difficulty && <span className={styles.difficulty} data-tone={level?.tone}>{difficulty}</span>}
          </div>
          {status}
        </div>
        <h2 className={styles.entryTitle}>{exercise.title}</h2>
        {tags.length > 0 && (
          <ul className={styles.tags} aria-label="知识点">
            {tags.map((tag) => <li className={styles.tag} key={tag}>{tag}</li>)}
          </ul>
        )}
        <div className={styles.stats}>
          <span>{solvers}</span>
          {rate && <span>{rate}</span>}
        </div>
      </Link>
    </motion.li>
  )
}
