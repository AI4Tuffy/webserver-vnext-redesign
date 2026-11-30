import type { TrainingPersonalOverviewModel } from '@Api'
import { ActionLink, DataState, SectionHeader, SpecItem, SpecStrip, SurfaceCard } from '../../../shared'
import { TrainingActivityCalendar } from './TrainingActivityCalendar'
import styles from './TrainingPage.module.css'

export function TrainingActivityPanel({
  overview,
  guest = false,
  error,
}: {
  guest?: boolean
  overview?: TrainingPersonalOverviewModel
  error?: unknown
}) {
  return (
    <SurfaceCard aria-label="学习足迹" className={styles.panel}>
      <SectionHeader title="学习足迹" actions={<span className={styles.stamp}>最近四个月</span>} />
      {guest ? (
        <div className={styles.calendarBody}>
          <ActionLink to="/account/login?returnUrl=%2Ftraining" shape="pill">
            登录查看学习足迹
          </ActionLink>
        </div>
      ) : overview ? (
        <>
          <SpecStrip className={styles.metrics}>
            <SpecItem label="平均进度" value={`${overview.averageProgress ?? 0}%`} />
            <SpecItem label="完成章节" value={overview.completedChapterCount ?? 0} />
            <SpecItem label="签到天数" value={overview.checkInDays ?? 0} />
            <SpecItem label="连续签到" value={overview.currentCheckInStreak ?? 0} />
          </SpecStrip>
          <div className={styles.calendarBody}>
            <TrainingActivityCalendar activity={overview.activity ?? []} />
          </div>
        </>
      ) : (
        <DataState loading={!error} title={error ? '学习记录暂不可用' : '正在读取学习记录'} />
      )}
    </SurfaceCard>
  )
}
