import { ArrowRight } from 'lucide-react'
import type { TrainingCourseModel } from '@Api'
import { ActionLink, PosterImage, SurfaceCard } from '../../../shared'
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
    <SurfaceCard aria-label="继续上次学习" className={styles.banner} padding="none">
      <div className={styles.cover}>
        <PosterImage alt="" seed={course.id} src={record.coverUrl} />
      </div>
      <div className={styles.content}>
        <span className={styles.kicker}>继续上次学习</span>
        <h2 className={styles.title}>{record.title || `课程 ${course.id}`}</h2>
        {chapter ? (
          <>
            <h3 className={styles.chapter}>
              第 {chapters.indexOf(chapter) + 1} 章 · {chapter.title}
            </h3>
            {chapter.summary && <p className={styles.summary}>{chapter.summary}</p>}
            <div className={styles.action}>
              <ActionLink shape="pill" tone="primary" to={`/training/courses/${course.id}/chapters/${chapter.id}`}>
                {knowsChapterHistory ? '继续学习' : '从首章读起'} <ArrowRight aria-hidden size={16} />
              </ActionLink>
              <span className={styles.progress}>
                已完成 {completed} / {total} 章
              </span>
            </div>
          </>
        ) : (
          <span className={styles.progress} role="status">
            正在读取章节…
          </span>
        )}
      </div>
    </SurfaceCard>
  )
}
