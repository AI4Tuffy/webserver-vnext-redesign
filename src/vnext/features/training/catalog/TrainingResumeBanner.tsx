import { ArrowRight } from 'lucide-react'
import type { TrainingCourseModel } from '@Api'
import { ActionLink, CraftedSpot } from '../../../shared'
import { useTrainingCourseDetail } from '../api/trainingLearnerApi'
import { chapterReadingChoice, courseProgress } from '../training'
import styles from './TrainingResumeBanner.module.css'

export function TrainingResumeBanner({
  course,
  lastChapterId,
}: {
  course: TrainingCourseModel & { id: number }
  lastChapterId?: number
}) {
  const { data: detail, error } = useTrainingCourseDetail(course.id, true)
  const record = detail ?? course
  const { chapters, next: chapter, knowsChapterHistory } = chapterReadingChoice(record, lastChapterId)
  if ((!chapter && (detail || error)) || (detail && !detail.canLearn)) return null
  const { completed, total } = courseProgress(record)

  return (
    <section className={styles.resume} aria-label="继续上次学习">
      <CraftedSpot kind="writing-note" className={styles.sketch} />
      <div className={styles.course}>
        <p className={styles.kicker}>
          继续上次学习{total > 0 && <> · <span>已完成 {completed} / {total} 章</span></>}
        </p>
        <h2 className={styles.title}>{record.title || `课程 ${course.id}`}</h2>
      </div>
      {chapter ? (
        <>
          <div className={styles.lesson}>
            <h3 className={styles.chapter}>第 {chapters.indexOf(chapter) + 1} 章 · {chapter.title}</h3>
            {chapter.summary && <p className={styles.summary}>{chapter.summary}</p>}
          </div>
          <ActionLink className={styles.continue} tone="primary" to={`/training/courses/${course.id}/chapters/${chapter.id}`}>
            {knowsChapterHistory ? '继续学习' : '从首章读起'} <ArrowRight aria-hidden className={styles.arrow} size={16} />
          </ActionLink>
        </>
      ) : (
        <span className={styles.kicker} role="status">正在读取章节…</span>
      )}
    </section>
  )
}
