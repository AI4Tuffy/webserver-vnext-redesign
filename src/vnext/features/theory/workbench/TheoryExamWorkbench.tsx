import { Check, ChevronLeft, ChevronRight, ListChecks, Save, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FocusEvent } from 'react'
import { TheoryAnswerSheetEditModel, TheoryPlayerPaperModel } from '@Api'
import {
  ActionButton,
  EditorActionBar,
  InlineFeedback,
  PageHeader,
  ResourceMeter,
  SectionHeader,
  SpecItem,
  SpecStrip,
  SurfaceCard,
  VNextDialog,
} from '../../../shared'
import { QuestionIndex, type IndexedTheoryQuestion } from './QuestionIndex'
import styles from './TheoryExamWorkbench.module.css'
import { TheoryQuestion } from './TheoryQuestion'
import { TheoryReviewFilter, TheoryReviewSummary } from './TheoryReviewSummary'
import { buildTheoryReview, type ReviewableTheoryQuestion } from './theoryReview'
import { useTheoryExamSession } from './useTheoryExamSession'

function formatTimestamp(value?: number | null) {
  if (!value) return '--'
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(value)
}

function revealStep(event: FocusEvent<HTMLButtonElement>) {
  if (event.currentTarget.matches(':focus-visible')) {
    event.currentTarget.scrollIntoView?.({ block: 'nearest', behavior: 'instant' })
  }
}

export function TheoryExamWorkbench({
  initialPaper,
  saveDraft,
  submit,
  deadline,
  onSubmitted,
  revealCorrectAnswers = false,
  scoreInParent = false,
}: {
  initialPaper: TheoryPlayerPaperModel
  saveDraft: (data: TheoryAnswerSheetEditModel) => Promise<TheoryPlayerPaperModel>
  submit: (data: TheoryAnswerSheetEditModel) => Promise<TheoryPlayerPaperModel>
  deadline?: number | null
  onSubmitted?: (paper: TheoryPlayerPaperModel) => void
  revealCorrectAnswers?: boolean
  /** 培训章节的通过状态栏会单独展示得分与满分。 */
  scoreInParent?: boolean
}) {
  const session = useTheoryExamSession({ initialPaper, saveDraft, submit, onSubmitted })
  const questions = useMemo(
    () =>
      ([...(session.paper.questions ?? [])] as ReviewableTheoryQuestion[])
        .filter((question) => question.id !== undefined)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [session.paper.questions]
  )
  const questionHeading = useRef<HTMLHeadingElement>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [indexOpen, setIndexOpen] = useState(false)
  const [questionFilter, setQuestionFilter] = useState<TheoryReviewFilter>('all')

  const reviewDataMissing = session.submitted && revealCorrectAnswers && (session.paper.answers?.length ?? 0) === 0
  const reviewSummary = useMemo(() => buildTheoryReview(questions, session.answers), [questions, session.answers])
  const canReview = session.submitted && revealCorrectAnswers && !reviewDataMissing && reviewSummary.available
  const reviewResults = useMemo(
    () => new Map(canReview ? reviewSummary.items.map((item) => [item.question.id ?? 0, item]) : []),
    [canReview, reviewSummary.items]
  )
  const indexedQuestions = useMemo<IndexedTheoryQuestion[]>(
    () => questions.map((question, questionIndex) => ({ question, questionIndex })),
    [questions]
  )
  const visibleQuestions = useMemo(
    () =>
      questionFilter === 'review' && canReview
        ? indexedQuestions.filter(({ question }) => reviewResults.get(question.id ?? 0)?.state !== 'correct')
        : indexedQuestions,
    [canReview, indexedQuestions, questionFilter, reviewResults]
  )
  const visiblePosition = visibleQuestions.findIndex(({ questionIndex }) => questionIndex === currentIndex)

  useEffect(() => {
    if (!questions.length) return
    setCurrentIndex((current) => Math.min(current, questions.length - 1))
  }, [questions.length])

  useEffect(() => {
    if (questionFilter !== 'review' || !canReview) return
    if (!visibleQuestions.length) {
      setQuestionFilter('all')
      return
    }
    if (visiblePosition < 0) setCurrentIndex(visibleQuestions[0].questionIndex)
  }, [canReview, questionFilter, visiblePosition, visibleQuestions])

  const answeredCount = questions.filter((question) => (session.answers[question.id ?? 0]?.length ?? 0) > 0).length
  const unansweredCount = Math.max(0, questions.length - answeredCount)
  const progress = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0
  const currentQuestion = questions[currentIndex]
  const currentQuestionId = currentQuestion?.id ?? 0
  const currentReviewResult = reviewResults.get(currentQuestionId)

  // Wait for the new question and for a mobile index dialog to return its focus.
  function focusQuestion() {
    window.requestAnimationFrame(() => {
      const target = questionHeading.current
      target?.focus({ preventScroll: true })
      target?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' })
    })
  }

  function changeFilter(next: TheoryReviewFilter) {
    setQuestionFilter(next)
    if (next !== 'review') return
    const firstMistake = indexedQuestions.find(
      ({ question }) => reviewResults.get(question.id ?? 0)?.state !== 'correct'
    )
    if (firstMistake && currentReviewResult?.state === 'correct') {
      setDirection(firstMistake.questionIndex < currentIndex ? 'backward' : 'forward')
      setCurrentIndex(firstMistake.questionIndex)
    }
    focusQuestion()
  }

  const goToQuestion = (nextIndex: number) => {
    const bounded = Math.min(Math.max(nextIndex, 0), questions.length - 1)
    setIndexOpen(false)
    focusQuestion()
    if (bounded === currentIndex) return
    setDirection(bounded > currentIndex ? 'forward' : 'backward')
    setCurrentIndex(bounded)
    void session.saveDraftNow()
  }

  const goToRelativeQuestion = (offset: number) => {
    if (visiblePosition < 0) return
    const next = visibleQuestions[visiblePosition + offset]
    if (next) goToQuestion(next.questionIndex)
  }

  const showSavedTime = Boolean(session.savedAt) && ['idle', 'saved'].includes(session.saveState)
  const saveLabel =
    session.saveState === 'saving'
      ? '正在保存'
      : session.saveState === 'dirty'
        ? '有未保存修改'
        : session.saveState === 'error'
          ? '保存失败'
          : session.savedAt
            ? '已保存'
            : '尚未修改'

  const confirmSubmit = async () => {
    const succeeded = await session.submitAnswers()
    if (succeeded) setConfirmOpen(false)
  }

  if (!questions.length) {
    return <InlineFeedback tone="danger">试卷中没有可作答题目，请联系比赛管理员检查试卷配置。</InlineFeedback>
  }

  return (
    <div className={styles.workbench}>
      <PageHeader
        border={false}
        density="compact"
        title={session.paper.title || '理论考试'}
        description={session.paper.description}
      />
      <div className={styles.overview}>
        <div className={styles.facts}>
          {(!session.submitted || !scoreInParent) && (
            <>
              <span>
                试卷满分 <strong className={styles.value}>{session.paper.totalScore ?? '—'}</strong>
              </span>
              {session.submitted && (
                <span>
                  得分 <strong className={styles.value}>{session.paper.score ?? '—'}</strong>
                </span>
              )}
            </>
          )}
          {deadline ? (
            <span>
              截止时间{' '}
              <time className={styles.date} dateTime={new Date(deadline).toISOString()}>
                {formatTimestamp(deadline)}
              </time>
            </span>
          ) : null}
          {session.submitted && (
            <span role="status">
              {session.paper.submittedAt ? (
                <time className={styles.date} dateTime={new Date(session.paper.submittedAt).toISOString()}>
                  {formatTimestamp(session.paper.submittedAt)}{' '}
                </time>
              ) : null}
              已提交 · 只读
            </span>
          )}
        </div>
        {!reviewDataMissing && !canReview && (
          <div className={styles.progress}>
            <ResourceMeter
              label="答题进度"
              value={answeredCount}
              max={questions.length}
              detail={`${answeredCount} / ${questions.length} 已作答 · ${progress}%`}
              tone="ink"
            />
          </div>
        )}
        <ActionButton
          aria-haspopup="dialog"
          className={styles.mobileIndex}
          icon={<ListChecks size={16} />}
          onClick={() => setIndexOpen(true)}
          size="sm"
          type="button"
        >
          题目索引
        </ActionButton>
      </div>
      {reviewDataMissing && !scoreInParent ? (
        <InlineFeedback>这份答卷只保留了总成绩，缺少逐题作答记录。</InlineFeedback>
      ) : null}
      {session.saveError ? (
        <div className={styles.feedbackRow}>
          <InlineFeedback tone="danger">{session.saveError}</InlineFeedback>
          <ActionButton onClick={() => session.saveDraftNow()} type="button">
            重试保存
          </ActionButton>
        </div>
      ) : null}
      {session.submitError && !confirmOpen ? (
        <InlineFeedback tone="danger">{session.submitError}</InlineFeedback>
      ) : null}

      {canReview ? (
        <TheoryReviewSummary
          filter={questionFilter}
          onFilterChange={changeFilter}
          questionCount={questions.length}
          review={reviewSummary}
        />
      ) : null}

      <div className={styles.examLayout}>
        <div className={styles.questionColumn}>
          {currentQuestion ? (
            <TheoryQuestion
              headingRef={questionHeading}
              direction={direction}
              disabled={session.submitted || session.submitting}
              key={currentQuestionId}
              onChange={(selectedIndexes) => session.updateAnswer(currentQuestionId, selectedIndexes)}
              onToggleReview={() => session.toggleReview(currentQuestionId)}
              number={currentIndex + 1}
              question={currentQuestion}
              review={session.reviewQuestionIds.has(currentQuestionId)}
              reviewResult={currentReviewResult}
              selectedIndexes={session.answers[currentQuestionId] ?? []}
            />
          ) : null}

          <nav aria-label="题目切换" className={styles.questionNavigation}>
            <ActionButton
              className={styles.step}
              onFocus={revealStep}
              disabled={visiblePosition <= 0}
              icon={<ChevronLeft size={17} />}
              onClick={() => goToRelativeQuestion(-1)}
              type="button"
            >
              上一题
            </ActionButton>
            <span className={styles.position}>
              {questionFilter === 'review'
                ? `错题 ${visiblePosition + 1} / ${visibleQuestions.length}`
                : `第 ${currentIndex + 1} / ${questions.length} 题`}
            </span>
            <ActionButton
              className={styles.step}
              onFocus={revealStep}
              disabled={visiblePosition < 0 || visiblePosition >= visibleQuestions.length - 1}
              onClick={() => goToRelativeQuestion(1)}
              type="button"
            >
              下一题
              <ChevronRight className={styles.nextIcon} size={17} aria-hidden />
            </ActionButton>
          </nav>
        </div>

        <SurfaceCard as="aside" className={styles.indexRail} padding="sm" aria-label="题目索引">
          <SectionHeader title="题目索引" />
          <QuestionIndex
            missingAnswers={reviewDataMissing}
            activeIndex={currentIndex}
            answers={session.answers}
            entries={visibleQuestions}
            onSelect={goToQuestion}
            reviewQuestionIds={session.reviewQuestionIds}
            reviewResults={reviewResults}
          />
        </SurfaceCard>
      </div>

      {!session.submitted && (
        <EditorActionBar
          className={styles.actionBar}
          status={
            <span className={styles.saveStatus} role="status" data-save-state={session.saveState}>
              {session.saveState === 'saved' && <Check aria-hidden className={styles.savedMark} size={16} />}
              {saveLabel}
              {showSavedTime && session.savedAt ? (
                <time className={styles.savedAt} dateTime={new Date(session.savedAt).toISOString()}>
                  {formatTimestamp(session.savedAt)}
                </time>
              ) : null}
            </span>
          }
        >
          <ActionButton
            disabled={session.saveState === 'saving' || session.submitting}
            className={styles.saveButton}
            icon={<Save size={17} />}
            onClick={() => session.saveDraftNow()}
            type="button"
          >
            保存草稿
          </ActionButton>
          <ActionButton
            className={styles.submitButton}
            disabled={session.submitting}
            icon={<Send size={17} />}
            onClick={() => setConfirmOpen(true)}
            tone="primary"
            type="button"
          >
            {session.submitting ? '正在提交' : '最终提交'}
          </ActionButton>
        </EditorActionBar>
      )}

      <VNextDialog
        description="提交后将立即判分，本次答卷不可再修改。多选题须完全匹配才得分。"
        closeDisabled={session.submitting}
        footer={
          <>
            <ActionButton disabled={session.submitting} onClick={() => setConfirmOpen(false)} type="button">
              继续检查
            </ActionButton>
            <ActionButton
              disabled={session.submitting}
              icon={<Send size={17} />}
              onClick={() => confirmSubmit()}
              tone="primary"
              type="button"
            >
              {session.submitting ? '正在提交' : '确认最终提交'}
            </ActionButton>
          </>
        }
        onClose={() => {
          if (!session.submitting) setConfirmOpen(false)
        }}
        open={confirmOpen && !session.submitted}
        title="确认提交答卷"
      >
        {session.submitError && confirmOpen ? (
          <InlineFeedback tone="danger">{session.submitError}</InlineFeedback>
        ) : null}
        <SpecStrip className={styles.confirmStats}>
          <SpecItem label="题目总数" value={questions.length} />
          <SpecItem label="已作答" value={answeredCount} />
          <SpecItem label="未作答" value={unansweredCount} />
        </SpecStrip>
      </VNextDialog>

      <VNextDialog title="题目索引" open={indexOpen} onClose={() => setIndexOpen(false)}>
        {indexOpen && (
          <QuestionIndex
            missingAnswers={reviewDataMissing}
            activeIndex={currentIndex}
            answers={session.answers}
            entries={visibleQuestions}
            onSelect={goToQuestion}
            reviewQuestionIds={session.reviewQuestionIds}
            reviewResults={reviewResults}
          />
        )}
      </VNextDialog>
    </div>
  )
}
