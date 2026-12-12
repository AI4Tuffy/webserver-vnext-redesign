import { Check, ChevronRight, Download, ExternalLink } from 'lucide-react'
import {
  TrainingCourseProgressStatus,
  TrainingCourseResourceType,
  type TrainingCourseModel,
  type TrainingCourseResourceModel,
} from '@Api'
import { HairlineItem, HairlineList } from '../../../shared/DataView'
import { MarkdownContent } from '../../../shared/MarkdownContent'
import { DataState, SectionHeader } from '../../../shared/Primitives'
import { safeResourceHref } from '../../../shared/urls'
import { chapterLearningStatus, orderedCourseChapters } from '../training'
import styles from './CourseSyllabus.module.css'

function ChapterMark({ index, status }: { index: number; status?: TrainingCourseProgressStatus | null }) {
  if (status === TrainingCourseProgressStatus.Completed) {
    return (
      <span role="img" aria-label="已完成" className={styles.check}>
        <Check size={13} strokeWidth={3} aria-hidden />
      </span>
    )
  }
  return (
    <span className={styles.number}>
      {status === TrainingCourseProgressStatus.Learning && (
        <span role="img" aria-label="当前章节" className={styles.dot} />
      )}
      {String(index + 1).padStart(2, '0')}
    </span>
  )
}

function ChapterOutline({ course, canRead }: { course: TrainingCourseModel; canRead: boolean }) {
  const chapters = orderedCourseChapters(course)
  return (
    <section id="course-syllabus" className={styles.outline} aria-label="章节大纲">
      <SectionHeader title="章节大纲" />
      {!canRead ? (
        <p className={styles.note}>报名通过后可进入章节并使用配套资料。</p>
      ) : chapters.length ? (
        <HairlineList aria-label="课程章节">
          {chapters.map((chapter, index) => {
            const labs = chapter.challenges?.length ?? 0
            const items = [
              labs ? `含 ${labs} 项实操实验` : '',
              chapter.theoryPaper?.isPublished ? '课后测验' : '',
            ].filter(Boolean)
            return (
              <HairlineItem
                className={styles.entry}
                key={chapter.id}
                to={`/training/courses/${course.id}/chapters/${chapter.id}`}
              >
                <div className={styles.chapter}>
                  <ChapterMark index={index} status={chapterLearningStatus(chapter)} />
                  <div className={styles.chapterCopy}>
                    <h3 className={styles.chapterTitle}>{chapter.title || `第 ${index + 1} 章`}</h3>
                    {chapter.summary?.trim() && <p className={styles.chapterSummary}>{chapter.summary}</p>}
                    {items.length > 0 && <span className={styles.note}>{items.join(' · ')}</span>}
                  </div>
                  <ChevronRight aria-hidden className={styles.arrow} size={16} />
                </div>
              </HairlineItem>
            )
          })}
        </HairlineList>
      ) : (
        <DataState title="暂无课程章节" description="章节发布后会显示在这里。" />
      )}
    </section>
  )
}

function CourseResources({ resources, canRead }: { resources: TrainingCourseResourceModel[]; canRead: boolean }) {
  return (
    <section id="course-resources" className={styles.section} aria-label="配套资料">
      <SectionHeader title="配套资料" />
      <ul className={styles.attachments}>
        {resources.map((resource, index) => {
          const href = canRead ? safeResourceHref(resource.downloadUrl || resource.externalUrl) : null
          const title = resource.title || resource.fileName || '课程资料'
          const isFile = resource.type === TrainingCourseResourceType.File
          return (
            <li key={resource.id ?? index} className={styles.attachment}>
              {href ? (
                <a
                  href={href}
                  className={styles.attachmentLink}
                  target={isFile ? undefined : '_blank'}
                  rel={isFile ? undefined : 'noopener noreferrer'}
                  aria-label={`${isFile ? '下载' : '打开'}${title}`}
                >
                  {title}
                  {isFile ? <Download size={16} aria-hidden /> : <ExternalLink size={15} aria-hidden />}
                </a>
              ) : (
                <span>{title}</span>
              )}
              {resource.description && <p className={styles.note}>{resource.description}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function CourseGuide({ guide }: { guide: string }) {
  return (
    <section id="course-guide" className={styles.guide} aria-label="课程导读">
      <SectionHeader title="课程导读" />
      <MarkdownContent source={guide} />
    </section>
  )
}

export function CourseSyllabus({ course, canRead }: { course: TrainingCourseModel; canRead: boolean }) {
  const resources = (course.resources ?? [])
    .filter((r) => r.isVisible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const guide = course.description?.trim() || ''
  const hasGuide = Boolean(guide && guide.replace(/\s+/g, ' ') !== course.summary?.trim().replace(/\s+/g, ' '))
  const longGuide = hasGuide && (guide.length > 480 || guide.split('\n').length > 12)
  const side = resources.length > 0 || (hasGuide && !longGuide)
  return (
    <div className={styles.body} data-split={side || undefined}>
      <div className={styles.main}>
        <ChapterOutline course={course} canRead={canRead} />
        {longGuide && <CourseGuide guide={guide} />}
      </div>
      {side && (
        <aside className={styles.margin}>
          {hasGuide && !longGuide && <CourseGuide guide={guide} />}
          {resources.length > 0 && <CourseResources resources={resources} canRead={canRead} />}
        </aside>
      )}
    </div>
  )
}
