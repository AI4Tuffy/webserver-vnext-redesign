import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { TrainingCourseModel } from '@Api'
import { PosterImage, SurfaceCard } from '../../../shared'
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
  const actionLabel = knowsChapterHistory ? '继续学习' : '从首章读起'
  const content = (
    <>
      <div className={styles.cover}>
        <PosterImage alt="" seed={course.id} src={record.coverUrl} tags={record.tags ?? course.tags} />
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
              <span className={styles.cta} data-shape="pill">
                {actionLabel} <ArrowRight aria-hidden size={16} />
              </span>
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
    </>
  )
  return (
    <SurfaceCard aria-label="继续上次学习" padding="none">
      {chapter ? (
        <Link
          aria-label={actionLabel}
          className={styles.banner}
          data-spot-host
          to={`/training/courses/${course.id}/chapters/${chapter.id}`}
        >
          {content}
        </Link>
      ) : (
        <div className={styles.banner}>{content}</div>
      )}
    </SurfaceCard>
  )
}
