import { ArrowRight } from 'lucide-react'
import { TrainingCourseChapterModel } from '@Api'
import { ActionLink } from '../../../shared/Interaction'
import { SectionHeader, StatusPill } from '../../../shared/Primitives'
import styles from './ChapterTasks.module.css'
import { trainingChapterProgress } from './trainingChapterDomain'

interface TrainingChapterTheoryPanelProps {
  courseId: number
  chapterId: number
  chapter: TrainingCourseChapterModel
  progress: ReturnType<typeof trainingChapterProgress>
}

export function TrainingChapterTheoryPanel({
  courseId,
  chapterId,
  chapter,
  progress,
}: TrainingChapterTheoryPanelProps) {
  const paper = chapter.theoryPaper
  if (!paper) return null

  return (
    <section className={styles.task} id="chapter-theory">
      <SectionHeader
        title={paper.title || '课后练习'}
        description={`${paper.questionCount ?? 0} 题 · 满分 ${paper.totalScore ?? 0} 分 · 章节要求 ${progress.theoryRate}%`}
      />
      <div className={styles.actions}>
        {progress.theorySubmitted ? (
          <StatusPill tone={progress.theorySatisfied ? 'success' : 'warning'}>
            {progress.theorySatisfied ? '已达到要求' : `得分 ${progress.theoryScore}/${progress.theoryTotal}`}
          </StatusPill>
        ) : (
          <StatusPill>尚未提交</StatusPill>
        )}
        {paper.isPublished ? (
          <ActionLink shape="pill" tone="primary" to={`/training/courses/${courseId}/chapters/${chapterId}/theory`}>
            {progress.theorySubmitted ? '查看答卷' : '进入练习'}
            <ArrowRight size={17} />
          </ActionLink>
        ) : null}
      </div>
    </section>
  )
}
