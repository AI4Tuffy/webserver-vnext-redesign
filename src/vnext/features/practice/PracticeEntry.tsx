import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router'
import { stampSubject } from '../../shared/art/LineStamp'
import { HairlineItem, LineSpot, LineStamp, StatusBadge } from '../../shared'
import type { ExerciseInfoDto } from './api/practiceApi'
import { practiceDifficultyLevels } from './usePracticeCatalog'
import styles from './PracticeEntry.module.css'

function knowledgeTags(exercise: ExerciseInfoDto) {
  const tags = new Set((exercise.tags ?? []).map((tag) => tag.trim()).filter((tag) => tag && !/^training:/i.test(tag)))
  if (exercise.type === 'DynamicContainer') tags.add('动态环境')
  return [...tags].slice(0, 3)
}

export function PracticeEntry({ exercise, grid }: { exercise: ExerciseInfoDto; grid: boolean }) {
  const level = practiceDifficultyLevels.find(({ values }) => values.includes(exercise.difficulty ?? ''))
  const difficulty = level?.label ?? exercise.difficulty
  const to = `/practice/challenge/${exercise.id}`
  const solvers = exercise.acceptedCount > 0 ? `${exercise.acceptedCount.toLocaleString('zh-CN')} 人解出` : '暂无人解出'
  const rate = exercise.submissionCount > 0 ? `通过率 ${Math.round(exercise.acceptedCount / exercise.submissionCount * 100)}%` : null
  const solved = exercise.solved && (
    <StatusBadge className={styles.completed} tone="success" icon={<Check aria-hidden size={12} />}>已完成</StatusBadge>
  )

  if (!grid) {
    return (
      <HairlineItem
        to={to}
        title={<span className={styles.listTitle}><LineSpot className={styles.listMark} icon={stampSubject(exercise.category).mark} />{exercise.title}</span>}
        summary={<span className={styles.stats}>{[solvers, rate].filter(Boolean).join(' · ')}</span>}
        meta={[exercise.category, difficulty].filter(Boolean).join(' · ')}
        trailing={solved || undefined}
      />
    )
  }

  const tags = knowledgeTags(exercise)
  return (
    <li className={styles.entry}>
      <Link className={styles.entryLink} to={to}>
        <div className={styles.entryHeader}>
          <LineStamp category={exercise.category} className={styles.stamp} />
          <div className={styles.entryMeta}>
            {exercise.category && <span className={styles.subjectName}>{exercise.category}</span>}
            {difficulty && <span className={styles.difficulty} data-tone={level?.tone}>{difficulty}</span>}
          </div>
          {solved || <ArrowUpRight aria-hidden className={styles.entryArrow} size={16} />}
        </div>
        <h2 className={styles.entryTitle}>{exercise.title}</h2>
        {tags.length > 0 && (
          <ul className={styles.tags} aria-label="知识点">
            {tags.map((tag) => <li className={styles.tag} key={tag}>{tag}</li>)}
          </ul>
        )}
        <div className={styles.colophon}>
          <span className={styles.stats}>{solvers}</span>
          {rate && <span className={styles.stats}>{rate}</span>}
        </div>
      </Link>
    </li>
  )
}
