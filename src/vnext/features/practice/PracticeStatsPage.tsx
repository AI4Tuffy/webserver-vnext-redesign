import { ArrowRight } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { ActionLink, DataState, LineStamp, PageHeader, PageShell, SectionHeader } from '../../shared'
import { AccuracyGauge, CompletionWheel, CoverageShelf } from '../../shared/ProgressFigures'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { useExercises, isUnauthorized } from './api/practiceApi'
import { CategoryProgress, DifficultyDistribution } from './PracticeDistributions'
import { calculatePracticeStats, type PracticeStats } from './practiceStats'
import styles from './PracticeStatsPage.module.css'

export { calculatePracticeStats }

function ProgressSummary({ stats }: { stats: PracticeStats }) {
  const { total, solved, byCategory, seen, accuracy, submissions, accepted } = stats
  return (
    <section className={styles.summary} aria-label="练习概况">
      <div className={styles.metric}>
        <CompletionWheel total={total} solved={solved} />
        <div className={styles.metricCopy}>
          已完成
          <span className={styles.value}>{solved}<span className={styles.maximum}> / {total} 题</span></span>
          <span className={styles.detail}>{total === solved ? '题库已全部完成' : `还剩 ${total - solved} 道题`}</span>
        </div>
      </div>
      <div className={styles.metric}>
        <AccuracyGauge percent={accuracy} />
        <div className={styles.metricCopy}>
          提交正确率
          <span className={styles.value}>{accuracy === null ? '—' : accuracy + '%'}</span>
          <span className={styles.detail}>{submissions ? `${accepted} 次正确 / ${submissions} 次提交` : '尚无提交'}</span>
        </div>
      </div>
      <div className={styles.metric}>
        <CoverageShelf categories={[...byCategory.values()]} />
        <div className={styles.metricCopy}>
          已尝试分类
          <span className={styles.value}>{seen}<span className={styles.maximum}> / {byCategory.size}</span></span>
          <span className={styles.detail}>
            {byCategory.size === seen ? '已尝试全部分类' : `还有 ${byCategory.size - seen} 类未尝试`}
          </span>
        </div>
      </div>
    </section>
  )
}

function PracticeNext({ stats }: { stats: PracticeStats }) {
  const unfinished = stats.pending.length > 0
  const exercises = (unfinished ? stats.pending : stats.untouched).slice(0, 3)
  if (!exercises.length) return null
  return (
    <section>
      <SectionHeader
        title={unfinished ? '继续练习' : '尚未尝试'}
        route="/practice?status=unsolved"
        routeLabel={`全部未完成 (${stats.total - stats.solved})`}
      />
      {exercises.map((item) => (
        <Link className={styles.exercise} key={item.id} to={'/practice/challenge/' + item.id}>
          <LineStamp category={item.category} />
          <span className={styles.copy}>
            <span className={styles.title}>{item.title}</span>
            <span className={styles.detail}>
              {[item.category, item.difficulty, unfinished && '已提交 ' + item.userSubmissionCount + ' 次'].filter(Boolean).join(' · ')}
            </span>
          </span>
          <ArrowRight aria-hidden className={styles.arrow} size={19} />
        </Link>
      ))}
    </section>
  )
}

function Legend({ stats }: { stats: PracticeStats }) {
  return (
    <div className={styles.key}>
      <span className={styles.legend} data-state="solved">已完成 {stats.solved}</span>
      <span className={styles.legend} data-state="pending">尝试中 {stats.pending.length}</span>
      <span className={styles.legend}>未提交 {stats.untouched.length}</span>
    </div>
  )
}

export function PracticeStatsPage() {
  useVNextPageTitle('练习统计')
  const { data: exercises, error } = useExercises()
  const unauthorized = error && isUnauthorized(error)
  const stats = useMemo(() => !unauthorized && exercises ? calculatePracticeStats(exercises) : undefined, [exercises, unauthorized])
  return (
    <PageShell className={styles.page}>
      <PageHeader title="练习统计" border={false} actions={stats?.total ? <Legend stats={stats} /> : null} />
      {unauthorized ? (
        <DataState
          title="登录后查看练习统计"
          spot="unlock-key"
          action={<ActionLink tone="primary" to="/account/login?returnUrl=%2Fpractice%2Fstats">登录</ActionLink>}
        />
      ) : stats?.total ? (
        <>
          <ProgressSummary stats={stats} />
          <div className={styles.charts}>
            <CategoryProgress stats={stats} />
            <div className={styles.side}>
              <DifficultyDistribution stats={stats} />
              <PracticeNext stats={stats} />
            </div>
          </div>
        </>
      ) : stats ? (
        <DataState title="暂无练习题目" description="题库开放练习后可查看完成情况。" />
      ) : (
        <DataState
          loading={!error}
          title={error ? '练习统计加载失败' : '练习统计加载中'}
          description={error ? '暂时无法读取个人练习记录，请稍后重试。' : '正在汇总各题的完成情况和提交记录。'}
        />
      )}
    </PageShell>
  )
}
