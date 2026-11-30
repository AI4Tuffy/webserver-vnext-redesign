import { Check, ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import type { TrainingCourseChapterModel } from '@Api'
import { TrainingCourseProgressStatus } from '@Api'
import styles from './TrainingChapterNavigation.module.css'
import { chapterDepth } from './trainingChapterDomain'

export function ChapterTree({
  courseId,
  currentChapterId,
  chapters,
}: {
  courseId: number
  currentChapterId: number
  chapters: TrainingCourseChapterModel[]
}) {
  return (
    <details className={styles.menu}>
      <summary className={styles.toggle}>
        课程目录
        <ChevronDown aria-hidden size={16} />
      </summary>
      <nav aria-label="课程章节" className={styles.entries}>
        {chapters.map((item, index) => {
          const completed = item.progressStatus === TrainingCourseProgressStatus.Completed || Boolean(item.completedAt)
          const id = item.id ?? 0
          return (
            <Link
              key={id}
              aria-current={id === currentChapterId ? 'page' : undefined}
              data-depth={chapterDepth(item, chapters)}
              className={styles.entry}
              to={`/training/courses/${courseId}/chapters/${id}`}
            >
              <span className={styles.ordinal}>{String(index + 1).padStart(2, '0')}</span>
              {item.title || `章节 ${index + 1}`}
              {completed && <Check aria-label="已完成" className={styles.done} size={14} />}
            </Link>
          )
        })}
      </nav>
    </details>
  )
}
export function ChapterOutline({ items }: { items: Array<{ id: string; label: string; level: 2 | 3 }> }) {
  return (
    <details className={styles.menu}>
      <summary className={styles.toggle}>
        本节目录
        <ChevronDown aria-hidden size={16} />
      </summary>
      <nav aria-label="文章目录" className={styles.entries}>
        {items.map((item) => (
          <a className={styles.entry} data-depth={item.level === 3 ? 1 : 0} href={`#${item.id}`} key={item.id}>
            {item.label}
          </a>
        ))}
      </nav>
    </details>
  )
}
