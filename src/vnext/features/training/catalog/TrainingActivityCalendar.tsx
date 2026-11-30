import type { TrainingActivityPointModel } from '@Api'
import ink from '../../../shared/HeatmapInk.module.css'
import styles from './TrainingActivityCalendar.module.css'

const millisecondsPerDay = 86_400_000
const visibleDays = 119
const weekdayLabels = ['一', '', '三', '', '五', '', '']

function activityLevel(point: TrainingActivityPointModel) {
  const value =
    (point.studyActions ?? 0) +
    (point.completedChapters ?? 0) * 2 +
    (point.acceptedChallenges ?? 0) * 2 +
    (point.checkedIn ? 1 : 0)
  if (value <= 0) return 0
  if (value <= 2) return 1
  if (value <= 5) return 2
  if (value <= 9) return 3
  return 4
}

function label(point: TrainingActivityPointModel) {
  const actions = point.studyActions ?? 0
  const chapters = point.completedChapters ?? 0
  const challenges = point.acceptedChallenges ?? 0
  return `${point.date}：学习 ${actions} 次，完成章节 ${chapters} 个，完成实验 ${challenges} 个${point.checkedIn ? '，已签到' : ''}`
}

// 按接口给出的自然日排入周一至周日；缺漏记录和首尾不完整的周保留在原位。
function calendarWeeks(activity: TrainingActivityPointModel[]) {
  const byDay = new Map<number, TrainingActivityPointModel>()
  for (const point of activity) {
    const date = Date.parse(`${point.date}T00:00:00Z`)
    if (Number.isFinite(date)) byDay.set(date, point)
  }
  if (!byDay.size) return []
  const last = Math.max(...byDay.keys())
  const first = Math.max(Math.min(...byDay.keys()), last - (visibleDays - 1) * millisecondsPerDay)
  const monday = first - ((new Date(first).getUTCDay() + 6) % 7) * millisecondsPerDay
  const weeks = []
  for (let start = monday; start <= last; start += 7 * millisecondsPerDay) {
    const cells = weekdayLabels.map((_, weekday) => byDay.get(start + weekday * millisecondsPerDay))
    const month = new Date(Math.max(start, first)).getUTCMonth() + 1
    weeks.push({ start, month, cells })
  }
  return weeks
}

export function TrainingActivityCalendar({ activity }: { activity: TrainingActivityPointModel[] }) {
  const weeks = calendarWeeks(activity)
  if (!weeks.length) return <p className={styles.empty}>暂无学习活动。</p>
  return (
    <div className={styles.calendar}>
      <div className={styles.months} aria-hidden="true">
        {weeks.map(({ month, start }, index) => (
          <span className={styles.month} key={start}>
            {month !== weeks[index - 1]?.month && (!weeks[index + 1] || weeks[index + 1].month === month)
              ? `${month}月`
              : ''}
          </span>
        ))}
      </div>
      <div className={styles.weekdays} aria-hidden="true">
        {weekdayLabels.map((day, index) => (
          <span key={index}>{day}</span>
        ))}
      </div>
      <div aria-label="最近四个月学习活跃度" className={styles.grid} role="img">
        {weeks.flatMap(({ start, cells }) =>
          cells.map((point, index) =>
            point ? (
              <span
                className={`${styles.day} ${ink.inkCell}`}
                data-level={activityLevel(point)}
                key={point.date}
                title={label(point)}
              />
            ) : (
              <span aria-hidden="true" key={start + index * millisecondsPerDay} />
            )
          )
        )}
      </div>
      <div className={styles.legend} aria-label="学习活跃度由低到高">
        较少
        {[0, 1, 2, 3, 4].map((level) => (
          <span aria-hidden="true" className={`${styles.day} ${ink.inkCell}`} data-level={level} key={level} />
        ))}
        较多
      </div>
    </div>
  )
}
