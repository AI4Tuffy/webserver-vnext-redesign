import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { TrainingCourseEnrollmentStatus, type TrainingCourseModel } from '@Api'
import { PosterImage } from '../../../shared'
import { courseProgress, courseTeacherNames } from '../training'
import styles from './TrainingCourseCard.module.css'

export function TrainingCourseCard({ course }: { course: TrainingCourseModel }) {
  const { total, completed, percent } = courseProgress(course)
  const teacher = courseTeacherNames(course)
  const enrolled = course.enrollmentStatus === TrainingCourseEnrollmentStatus.Approved || course.canLearn
  const tags = course.tags
    ?.filter(Boolean)
    .map((tag) => `#${tag}`)
    .join('  ')
  return (
    <Link className={styles.card} to={`/training/courses/${course.id}`}>
      <div className={styles.cover}>
        <PosterImage alt="" seed={course.id} src={course.coverUrl} tags={course.tags} title={course.title} />
      </div>
      <div className={styles.copy}>
        {tags && <span className={styles.tags}>{tags}</span>}
        <h2 className={styles.title}>{course.title || `课程 ${course.id}`}</h2>
        {course.summary && <p className={styles.summary}>{course.summary}</p>}
        <div className={styles.footer}>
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
