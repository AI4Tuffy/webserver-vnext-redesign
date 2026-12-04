import { Check } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { TrainingCourseEnrollmentStatus, type TrainingCourseModel } from '@Api'
import { PosterImage } from '../../../shared'
import { courseProgress, courseTeacherNames } from '../training'
import styles from './TrainingCourseCard.module.css'

export function TrainingCourseCard({ course }: { course: TrainingCourseModel }) {
  const titleId = useId()
  const footerId = useId()
  const { total, completed, percent } = courseProgress(course)
  const teacher = courseTeacherNames(course)
  const enrolled = course.enrollmentStatus === TrainingCourseEnrollmentStatus.Approved || course.canLearn
  const category = course.tags?.map((tag) => tag?.trim().replace(/^#+\s*/, '')).find(Boolean)
  return (
    <Link
      aria-labelledby={titleId}
      aria-describedby={footerId}
      className={styles.card}
      to={`/training/courses/${course.id}`}
    >
      {category && (
        <span className={styles.category}>
          <span aria-hidden="true" className={styles.categoryMark} />
          <span className={styles.categoryName}>{category}</span>
        </span>
      )}
      <div className={styles.cover}>
        <PosterImage alt="" seed={course.id} src={course.coverUrl} tags={course.tags} title={course.title} />
      </div>
      <div className={styles.copy}>
        <h2 className={styles.title} id={titleId}>
          {course.title || `课程 ${course.id}`}
        </h2>
        {course.summary && <p className={styles.summary}>{course.summary}</p>}
        <div className={styles.footer} id={footerId}>
          <span>{[teacher, `${total} 章`].filter(Boolean).join(' · ')}</span>
          {enrolled &&
            total > 0 &&
            (completed === total ? (
              <span className={styles.complete} aria-label="已完成课程">
                <Check size={15} aria-hidden /> 已完成
              </span>
            ) : (
              <span className={styles.percent}>进度 {percent}%</span>
            ))}
        </div>
      </div>
    </Link>
  )
}
