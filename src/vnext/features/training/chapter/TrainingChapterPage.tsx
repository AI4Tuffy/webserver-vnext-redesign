import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import {
  DataState,
  MarkdownContent,
  PageHeader,
  PageShell,
  SectionHeader,
  SplitWorkspace,
  StatusBadge,
} from '../../../shared'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import { TrainingChapterCompletionPanel } from './TrainingChapterCompletionPanel'
import { ChapterOutline, ChapterTree } from './TrainingChapterNavigation'
import styles from './TrainingChapterPage.module.css'
import { TrainingChapterTheoryPanel } from './TrainingChapterTheoryPanel'
import { TrainingChapterVideo } from './TrainingChapterVideo'
import { TrainingLabCard } from './TrainingLabCard'
import { useTrainingChapterController } from './useTrainingChapterController'

export function TrainingChapterPage() {
  const { courseId, chapterId } = useParams()
  const courseNumber = Number(courseId),
    chapterNumber = Number(chapterId)
  const location = useLocation()
  const controller = useTrainingChapterController(courseNumber, chapterNumber, location.hash)
  const { course, chapter, progress } = controller
  useVNextPageTitle(chapter?.title || '课程章节')
  if (!controller.validIds || !course || !chapter || !progress) {
    return (
      <PageShell>
        {!controller.validIds ? (
          <DataState description="课程或章节编号不是有效数字。" title="章节参数错误" />
        ) : controller.loading ? (
          <DataState loading title="章节加载中" />
        ) : (
          <DataState description="章节不存在，或当前账户尚未获得课程学习权限。" title="无法打开章节" />
        )}
      </PageShell>
    )
  }
  const challenges = [...(chapter.challenges ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    <PageShell>
      <div className={styles.byline}>
        <Link className={styles.courseLink} to={`/training/courses/${courseNumber}`}>
          {course.title || '课程详情'}
        </Link>
        <span>第 {Math.max(1, controller.currentIndex + 1)} 章</span>
      </div>
      <PageHeader
        title={chapter.title || `章节 ${chapterNumber}`}
        description={chapter.summary}
        actions={
          <div className={styles.byline}>
            <span>阅读进度 {progress.completed ? 100 : (chapter.readPercent ?? 0)}%</span>
            <StatusBadge tone={progress.completed ? 'success' : 'neutral'}>
              {progress.completed ? '已完成' : '学习中'}
            </StatusBadge>
          </div>
        }
      />
      <SplitWorkspace
        asideWidth="wide"
        aside={
          <div className={styles.tasks}>
            {challenges.length > 0 && (
              <section id="chapter-labs" className={styles.labs}>
                <SectionHeader
                  title="章节实验"
                  actions={
                    <StatusBadge tone={progress.challengesSatisfied ? 'success' : 'neutral'}>
                      {progress.solvedChallengeCount} / {progress.requiredChallengeCount || challenges.length}
                    </StatusBadge>
                  }
                />
                {challenges.map((challenge) => (
                  <TrainingLabCard
                    chapterId={chapterNumber}
                    courseId={courseNumber}
                    challenge={challenge}
                    key={challenge.exerciseChallengeId}
                    refreshProgress={controller.refreshProgress}
                  />
                ))}
              </section>
            )}
            <TrainingChapterTheoryPanel
              chapter={chapter}
              chapterId={chapterNumber}
              courseId={courseNumber}
              progress={progress}
            />
            <TrainingChapterCompletionPanel
              completing={controller.completing}
              feedback={controller.completionFeedback}
              onComplete={controller.completeChapter}
              progress={progress}
            />
          </div>
        }
      >
        <div className={styles.reading}>
          <div className={styles.navigation} key={chapterNumber}>
            <ChapterTree
              chapters={controller.orderedChapters}
              courseId={courseNumber}
              currentChapterId={chapterNumber}
            />
            <ChapterOutline items={controller.outline} />
          </div>
          <TrainingChapterVideo chapter={chapter} />
          <article aria-label="章节正文" id="chapter-content" className={styles.article}>
            <MarkdownContent source={chapter.content || '暂无章节正文。'} />
          </article>
          <nav aria-label="前后章节" className={styles.pagination}>
            {controller.previousChapter?.id && (
              <Link
                className={styles.previous}
                to={`/training/courses/${courseNumber}/chapters/${controller.previousChapter.id}`}
              >
                <ArrowLeft size={16} />
                上一章 · {controller.previousChapter.title}
              </Link>
            )}
            {controller.nextChapter?.id && (
              <Link
                className={styles.next}
                to={`/training/courses/${courseNumber}/chapters/${controller.nextChapter.id}`}
              >
                下一章 · {controller.nextChapter.title}
                <ArrowRight size={16} />
              </Link>
            )}
          </nav>
        </div>
      </SplitWorkspace>
    </PageShell>
  )
}
