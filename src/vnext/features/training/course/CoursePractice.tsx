import type { TrainingCourseChapterModel } from '@Api'
import { HairlineItem, HairlineList } from '../../../shared/DataView'
import { DataState, SectionHeader } from '../../../shared/Primitives'

export function CoursePractice({ courseId, chapters }: { courseId: number; chapters: TrainingCourseChapterModel[] }) {
  const entries = chapters.flatMap((chapter) => {
    const path = `/training/courses/${courseId}/chapters/${chapter.id}`
    const items = []
    if (chapter.theoryPaper?.isPublished) {
      items.push({
        path: `${path}/theory`,
        title: chapter.theoryPaper.title || '章节测验',
        summary: chapter.title,
        detail: `${chapter.theoryPaper.questionCount ?? 0} 题`,
      })
    }
    if (chapter.challenges?.length) {
      items.push({
        path: `${path}#chapter-labs`,
        title: chapter.title || '章节实验',
        summary: '章节实验',
        detail: `${chapter.challenges.length} 项实验`,
      })
    }
    return items
  })
  return (
    <>
      <SectionHeader title="课后练习" />
      {entries.length ? (
        <HairlineList aria-label="可做练习">
          {entries.map((item) => (
            <HairlineItem
              key={item.path}
              to={item.path}
              title={item.title}
              summary={item.summary}
              trailing={item.detail}
            />
          ))}
        </HairlineList>
      ) : (
        <DataState title="暂无已发布的练习" />
      )}
    </>
  )
}
