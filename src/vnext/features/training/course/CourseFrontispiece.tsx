import { ArrowRight, Pencil, Send } from 'lucide-react'
import { Link } from 'react-router'
import { TrainingCourseEnrollmentStatus, TrainingCourseStatus, type TrainingCourseModel } from '@Api'
import { ActionButton, ActionLink } from '../../../shared/Interaction'
import { PageHeader, PosterImage, StatusPill } from '../../../shared/Primitives'
import { useCurrentAccount } from '../../account/useCurrentAccount'
import { readPosition } from '../readingPosition'
import { chapterReadingChoice, courseProgress } from '../training'
import { CourseModeSwitch } from './CourseNavigation'
import styles from './TrainingCoursePage.module.css'

export function CourseFrontispiece({
  course,
  managing,
  canRead,
  onMode,
  onEnroll,
  onCancel,
  submitting,
}: {
  course: TrainingCourseModel
  managing: boolean
  canRead: boolean
  onMode?: (managing: boolean) => void
  onEnroll: () => void
  onCancel: () => Promise<void>
  submitting: boolean
}) {
  const { user } = useCurrentAccount()
  const { chapters, next, knowsChapterHistory } = chapterReadingChoice(
    course,
    readPosition(user?.userId, course.id)?.chapterId
  )
  const start = next ?? chapters[0]
  const progress = courseProgress(course)
  const total = course.totalChapterCount ?? course.chapterCount ?? chapters.length
  const teachers = (course.teachers ?? []).filter((t) => t.realName?.trim() || t.userName?.trim())
  const pending = course.enrollmentStatus === TrainingCourseEnrollmentStatus.Pending
  const draft = course.status === TrainingCourseStatus.Draft
  const archived = course.status === TrainingCourseStatus.Archived
  const number = next ? chapters.indexOf(next) + 1 : 1
  let studyLabel = '开始学习'
  if (!next) studyLabel = '从头复习'
  else if (knowsChapterHistory) studyLabel = `继续第 ${number} 章：${next.title || '阅读讲义'}`
  else if (progress.completed > 0) studyLabel = `从第 ${number} 章读起`
  const title = course.title || '课程详情'
  return (
    <div className={styles.frontispiece}>
      <div className={styles.topline}>
        <div className={styles.colophon}>
          {course.tags?.filter(Boolean).map((tag, i) => (
            <span className={styles.fact} key={i}>
              {tag}
            </span>
          ))}
          {teachers.length > 0 && (
            <span className={styles.fact}>
              任课教师：
              {teachers.map((teacher, i) => (
                <span key={teacher.teacherId || i}>
                  {i > 0 && '、'}
                  {teacher.teacherId ? (
                    <Link className={styles.textLink} to={`/users/${teacher.teacherId}`}>
                      {teacher.realName || teacher.userName}
                    </Link>
                  ) : (
                    teacher.realName || teacher.userName
                  )}
                </span>
              ))}
            </span>
          )}
          <span className={styles.fact}>共 {total} 章</span>
          {onMode && (draft || archived) && (
            <StatusPill tone={draft ? 'warning' : 'neutral'}>{draft ? '草稿' : '已归档'}</StatusPill>
          )}
        </div>
        {onMode && <CourseModeSwitch managing={managing} onChange={onMode} />}
      </div>
      <div className={styles.hero} data-managing={managing || undefined}>
        <div className={styles.copy}>
          <PageHeader border={false} title={title} description={managing ? undefined : course.summary} />
        </div>
        {!managing && (
          <div className={styles.cover}>
            <PosterImage
              key={course.coverUrl}
              alt={`${title}封面`}
              title={course.title}
              src={course.coverUrl}
              seed={course.id}
              tags={course.tags}
            />
          </div>
        )}
        <div className={styles.actions}>
          {managing ? (
            course.canEdit && (
              <ActionLink shape="pill" size="sm" icon={<Pencil size={15} />} to={`/training/courses/${course.id}/edit`}>
                编辑课程
              </ActionLink>
            )
          ) : (
            <>
              {canRead ? (
                start && (
                  <ActionLink
                    shape="pill"
                    tone="primary"
                    className={styles.start}
                    to={`/training/courses/${course.id}/chapters/${start.id}`}
                  >
                    <span>{studyLabel}</span> <ArrowRight size={16} aria-hidden />
                  </ActionLink>
                )
              ) : pending ? (
                <ActionButton shape="pill" disabled={submitting} onClick={onCancel}>
                  撤回申请
                </ActionButton>
              ) : (
                <ActionButton shape="pill" tone="primary" icon={<Send size={15} />} onClick={onEnroll}>
                  {course.enrollmentStatus === TrainingCourseEnrollmentStatus.Rejected ? '重新申请' : '申请报名'}
                </ActionButton>
              )}
              {canRead && total > 0 && (
                <span className={styles.progress}>
                  已完成 {progress.completed} / {total} 章
                </span>
              )}
              {pending && <span className={styles.progress}>报名待审核</span>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
