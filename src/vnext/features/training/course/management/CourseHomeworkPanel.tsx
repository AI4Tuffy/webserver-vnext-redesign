import { BookOpenCheck, Pencil } from 'lucide-react'
import { TrainingCourseModel } from '@Api'
import { HairlineItem, HairlineList } from '../../../../shared/DataView'
import { ActionLink } from '../../../../shared/Interaction'
import { DataState, SectionHeader, StatusPill } from '../../../../shared/Primitives'

export function CourseHomeworkPanel({ course }: { course: TrainingCourseModel }) {
  const courseId = course.id ?? 0
  const chapters = [...(course.chapters ?? [])].sort((left, right) => (left.order ?? 0) - (right.order ?? 0))

  return (
    <section>
      <SectionHeader title="课后练习" />
      {chapters.length ? (
        <HairlineList aria-label="课后练习列表">
          {chapters.map((chapter, index) => {
            const configured = Boolean(chapter.theoryPaper?.id || chapter.theoryPaper?.questionCount)
            return (
              <HairlineItem
                key={chapter.id}
                leading={String(index + 1).padStart(2, '0')}
                title={chapter.title || `章节 ${index + 1}`}
                summary={
                  configured
                    ? `${chapter.theoryPaper?.questionCount ?? 0} 题 · ${chapter.theoryPaper?.totalScore ?? 0} 分 · 通过线 ${chapter.theoryPaper?.passRate ?? 0}%`
                    : '尚未配置课后练习'
                }
                meta={
                  <StatusPill tone={chapter.theoryPaper?.isPublished ? 'success' : configured ? 'warning' : 'neutral'}>
                    {chapter.theoryPaper?.isPublished ? '已发放' : configured ? '草稿' : '未配置'}
                  </StatusPill>
                }
                trailing={
                  chapter.id ? (
                    <ActionLink
                      size="sm"
                      shape="pill"
                      aria-label={`配置 ${chapter.title || '章节'} 的课后练习`}
                      to={`/training/courses/${courseId}/chapters/${chapter.id}/theory-edit`}
                    >
                      {configured ? <Pencil size={16} /> : <BookOpenCheck size={16} />}
                      {configured ? '配置' : '创建'}
                    </ActionLink>
                  ) : null
                }
              />
            )
          })}
        </HairlineList>
      ) : (
        <DataState description="请先创建课程章节，再配置章节课后练习。" title="暂无课程章节" />
      )}
    </section>
  )
}
