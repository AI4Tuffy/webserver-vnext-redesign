import type { TrainingPersonalOverviewModel } from '@Api'
import { DataState, SectionHeader, SpecItem, SpecStrip } from '../../../shared'
import { TrainingActivityCalendar } from './TrainingActivityCalendar'
import styles from './TrainingPage.module.css'

export function TrainingActivityPanel({
  overview,
  error,
}: {
  overview?: TrainingPersonalOverviewModel
  error?: unknown
}) {
  return (
    <section aria-label="学习足迹" className={styles.activity}>
      <SectionHeader title="学习足迹" description="最近四个月的阅读、章节完成、实验与签到记录。" />
      {overview ? (
        <>
          <SpecStrip className={styles.metrics}>
            <SpecItem label="平均进度" value={`${overview.averageProgress ?? 0}%`} />
            <SpecItem label="完成章节" value={overview.completedChapterCount ?? 0} />
            <SpecItem label="签到天数" value={overview.checkInDays ?? 0} />
            <SpecItem label="连续签到" value={overview.currentCheckInStreak ?? 0} />
          </SpecStrip>
          {overview.activity?.length ? (
            <TrainingActivityCalendar activity={overview.activity} days={119} />
          ) : (
            <p className={styles.muted}>暂无学习活动。</p>
          )}
        </>
      ) : (
        <DataState loading={!error} title={error ? '学习记录暂不可用' : '正在读取学习记录'} />
      )}
    </section>
  )
}
