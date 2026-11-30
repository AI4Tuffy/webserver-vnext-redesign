import { ArrowUpRight, BookOpen, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import type { TrainingCourseModel } from '@Api'
import { PosterImage, ResourceMeter, StatusBadge } from '../../../shared'
import { courseProgress, courseStatusLabel, courseStatusTone, courseTeacherNames } from '../training'
import styles from './TrainingCourseCard.module.css'

export function TrainingCourseCard({ course, featured = false }: { course: TrainingCourseModel; featured?: boolean }) {
  const { total, completed, percent } = courseProgress(course)
  const teacherNames = courseTeacherNames(course)
  const title = course.title?.trim() || `课程 ${course.id}`
  return (
    <Link className={styles.card} data-featured={featured || undefined} to={`/training/courses/${course.id}`}>
      <div className={styles.poster}>
        <PosterImage alt="" seed={course.id} src={course.coverUrl} tone={course.canEdit ? 'orange' : 'blue'} />
      </div>
      <div className={styles.body}>
        <div className={styles.tags}>
          <StatusBadge tone={courseStatusTone(course)}>{courseStatusLabel(course)}</StatusBadge>
          {course.tags?.slice(0, 3).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <h3 className={styles.title}>{title}</h3>
        {course.summary && <p className={styles.summary}>{course.summary}</p>}
        <div className={styles.meta}>
          {teacherNames && (
            <span className={styles.fact}>
              <UserRound aria-hidden size={14} />
              {teacherNames}
            </span>
          )}
          <span className={styles.fact}>
            <BookOpen aria-hidden size={14} />
            {total} 章
          </span>
        </div>
        <ResourceMeter label="学习进度" tone="ink" value={completed} max={total} detail={`${percent}%`} />
        {featured && (
          <span className={styles.open}>
            {course.canLearn ? '继续学习' : '查看课程'}
            <ArrowUpRight aria-hidden size={16} />
          </span>
        )}
      </div>
    </Link>
  )
}
