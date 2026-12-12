import { SectionHeader, SegmentedControl, segmentedItemClassName, SpecItem, SpecStrip } from '../../../shared'
import styles from './TheoryReviewSummary.module.css'
import type { TheoryReviewSummary as ReviewSummary } from './theoryReview'

export type TheoryReviewFilter = 'all' | 'review'

export function TheoryReviewSummary({
  questionCount,
  review,
  filter,
  onFilterChange,
}: {
  questionCount: number
  review: ReviewSummary
  filter: TheoryReviewFilter
  onFilterChange: (filter: TheoryReviewFilter) => void
}) {
  return (
    <section className={styles.summary} aria-label={`答卷复盘，共 ${questionCount} 题`}>
      <SectionHeader
        title="答卷复盘"
        actions={
          <SegmentedControl
            activeKey={filter}
            aria-label="复盘题目范围"
            className={styles.filters}
            role="group"
            size="sm"
          >
            <button
              aria-pressed={filter === 'all'}
              className={segmentedItemClassName}
              onClick={() => onFilterChange('all')}
              type="button"
            >
              全部题目
            </button>
            <button
              aria-pressed={filter === 'review'}
              className={segmentedItemClassName}
              disabled={!review.reviewCount}
              onClick={() => onFilterChange('review')}
              type="button"
            >
              仅看错题 ({review.reviewCount})
            </button>
          </SegmentedControl>
        }
      />
      <SpecStrip className={styles.metrics}>
        <SpecItem label="正确" tone="success" value={review.correctCount} />
        <SpecItem label="错误" tone={review.incorrectCount ? 'danger' : 'neutral'} value={review.incorrectCount} />
        <SpecItem label="未作答" value={review.unansweredCount} />
        <SpecItem label="正确率" value={`${review.accuracy}%`} />
      </SpecStrip>
    </section>
  )
}
