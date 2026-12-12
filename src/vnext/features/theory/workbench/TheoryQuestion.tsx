import { Bookmark, Check, CircleCheck, CircleX } from 'lucide-react'
import { useId, type Ref } from 'react'
import { TheoryQuestionType } from '@Api'
import accessibility from '../../../shared/Accessibility.module.css'
import { MarkdownContent } from '../../../shared/MarkdownContent'
import { StatusBadge } from '../../../shared/Primitives'
import styles from './TheoryQuestion.module.css'
import { questionTypeLabel, reviewStateLabel } from './theoryDisplay'
import type { ReviewableTheoryQuestion, TheoryReviewItem } from './theoryReview'

function optionKey(index: number) {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1)
}

export function TheoryQuestion({
  number,
  question,
  headingRef,
  selectedIndexes,
  disabled,
  direction,
  onChange,
  review,
  onToggleReview,
  reviewResult,
}: {
  number: number
  question: ReviewableTheoryQuestion
  headingRef: Ref<HTMLHeadingElement>
  selectedIndexes: number[]
  disabled: boolean
  direction: 'forward' | 'backward'
  onChange: (selectedIndexes: number[]) => void
  review: boolean
  onToggleReview: () => void
  reviewResult?: TheoryReviewItem
}) {
  const headingId = useId()
  const multiple = question.type === TheoryQuestionType.MultipleChoice
  const questionId = question.id ?? 0
  const selected = new Set(selectedIndexes)

  const changeOption = (index: number, checked: boolean) => {
    if (disabled) return
    if (!multiple) {
      onChange([index])
      return
    }
    const next = new Set(selected)
    if (checked) next.add(index)
    else next.delete(index)
    onChange([...next])
  }

  return (
    <article className={styles.question} aria-labelledby={headingId} data-direction={direction}>
      <header className={styles.questionHeader}>
        <div className={styles.questionMeta}>
          <span className={styles.number}>第 {number} 题</span>
          <span>{questionTypeLabel(question.type)}</span>
          <span>{question.score ?? 0} 分</span>
          {reviewResult ? (
            <StatusBadge tone={reviewResult.state === 'correct' ? 'success' : 'danger'}>
              {reviewStateLabel(reviewResult.state)}
            </StatusBadge>
          ) : null}
        </div>
        {!disabled ? (
          <button aria-pressed={review} className={styles.reviewButton} onClick={onToggleReview} type="button">
            <Bookmark aria-hidden className={styles.mark} fill={review ? 'currentColor' : 'none'} size={16} />
            {review ? '已标记待检查' : '标记待检查'}
          </button>
        ) : null}
      </header>

      <h2 className={styles.title} id={headingId} ref={headingRef} tabIndex={-1}>
        {question.title || `题目 ${questionId}`}
      </h2>
      {question.content ? (
        <MarkdownContent source={question.content} className={styles.content} compactHeadings />
      ) : null}

      <fieldset className={styles.options} disabled={disabled}>
        <legend className={accessibility.srOnly}>{questionTypeLabel(question.type)}选项</legend>
        {(question.options ?? []).map((option, index) => {
          const checked = selected.has(index)
          const correct = reviewResult?.correctIndexes.includes(index) ?? false
          const incorrect = Boolean(reviewResult && checked && !correct)
          const resultLabel = correct ? (checked ? '选对' : '正确选项') : incorrect ? '错选' : undefined
          const inputId = `theory-${questionId}-${index}`
          const state = correct ? 'correct' : incorrect ? 'incorrect' : checked ? 'selected' : undefined
          return (
            <label className={styles.option} data-state={state} htmlFor={inputId} key={inputId}>
              <input
                className={styles.input}
                aria-description={resultLabel}
                checked={checked}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible')) {
                    event.currentTarget.parentElement?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' })
                  }
                }}
                id={inputId}
                name={`theory-${questionId}`}
                onChange={(event) => changeOption(index, event.currentTarget.checked)}
                type={multiple ? 'checkbox' : 'radio'}
                value={index}
              />
              <span className={styles.optionKey}>{optionKey(index)}</span>
              <span className={styles.optionText}>{option}</span>
              {resultLabel ? (
                <span className={styles.result} aria-hidden="true">
                  {resultLabel}
                  {correct ? <CircleCheck size={18} /> : <CircleX size={18} />}
                </span>
              ) : checked ? (
                <Check aria-hidden="true" className={styles.result} size={18} />
              ) : null}
            </label>
          )
        })}
      </fieldset>
    </article>
  )
}
