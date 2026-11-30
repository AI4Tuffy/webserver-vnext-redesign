import { isAxiosError } from 'axios'
import { CalendarCheck, Plus } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router'
import { TrainingCourseStatus, type TrainingCourseModel } from '@Api'
import {
  ActionButton,
  ActionLink,
  DataState,
  EditorialPlate,
  FilterBar,
  HairlineItem,
  HairlineList,
  InlineFeedback,
  PageHeader,
  PageShell,
  SearchInput,
  SectionHeader,
  SurfaceCard,
  SegmentedControl,
  segmentedItemClassName,
} from '../../../shared'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import { useCurrentAccount } from '../../account/useCurrentAccount'
import { trainingLearnerApi, useTrainingCourses, useTrainingOverview } from '../api/trainingLearnerApi'
import { courseProgress, courseStatusLabel, matchesScope, trainingScopes } from '../training'
import { TrainingActivityPanel } from './TrainingActivityPanel'
import { TrainingCourseCard } from './TrainingCourseCard'
import styles from './TrainingPage.module.css'

const emptyCourses: TrainingCourseModel[] = []

function newestFirst(a: TrainingCourseModel, b: TrainingCourseModel) {
  return (b.lastStudiedAt ?? b.updatedAt ?? 0) - (a.lastStudiedAt ?? a.updatedAt ?? 0)
}

export function TrainingPage() {
  useVNextPageTitle('培训')
  const { isTeacher, isAuthenticated, error: accountError } = useCurrentAccount()
  const guest = !isAuthenticated && isAxiosError(accountError) && accountError.response?.status === 401
  const [params, setParams] = useSearchParams()
  const { key: locationKey } = useLocation()
  const navigationType = useNavigationType()
  const pendingSearches = useRef<string[]>([])
  useLayoutEffect(() => {
    // Rapid input can arrive before a previous navigation has rendered.
    const pending = pendingSearches.current
    const committed = pending.lastIndexOf(params.toString())
    if (navigationType === 'POP' || committed < 0) pending.length = 0
    else pending.splice(0, committed + 1)
  }, [locationKey, navigationType, params])
  const { data, error } = useTrainingCourses()
  const overview = useTrainingOverview(isAuthenticated)
  const [feedback, setFeedback] = useState<'success' | 'danger' | null>(null)
  const courses = data ?? emptyCourses
  const query = params.get('q') ?? ''
  const tag = params.get('tag') ?? ''
  const scope = trainingScopes.find((item) => item.id === params.get('scope'))?.id ?? 'all'
  const tags = useMemo(
    () =>
      [...new Set(courses.flatMap((course) => course.tags ?? []).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'zh-CN')
      ),
    [courses]
  )
  const recent = useMemo(() => [...courses].sort(newestFirst), [courses])
  const learning = recent.find((course) => matchesScope(course, 'learning'))
  const featured = learning ?? recent.find((course) => course.status === TrainingCourseStatus.Published)
  const teaching = recent.filter((course) => course.canEdit)
  const personal = (
    teaching.length ? teaching : recent.filter((course) => course.canLearn || course.lastStudiedAt)
  ).slice(0, 3)
  const keyword = query.trim().toLocaleLowerCase('zh-CN')
  const visible = courses.filter(
    (course) =>
      matchesScope(course, scope) &&
      (!tag || course.tags?.includes(tag)) &&
      (!keyword ||
        [course.title, course.summary, ...(course.tags ?? [])].join(' ').toLocaleLowerCase('zh-CN').includes(keyword))
  )

  function filter(key: 'q' | 'scope' | 'tag', value: string) {
    const pending = pendingSearches.current
    const current = pending.at(-1) ?? params.toString()
    const next = new URLSearchParams(current)
    if (value && !(key === 'tag' && next.get(key) === value)) next.set(key, value)
    else next.delete(key)
    const search = next.toString()
    if (search === current) return
    pending.push(search)
    setParams(next, { replace: key === 'q', preventScrollReset: true })
  }

  async function checkIn() {
    if (!overview.data || overview.data.checkedInToday) return
    setFeedback(null)
    try {
      const result = await trainingLearnerApi.checkIn()
      await overview.mutate(result, { revalidate: false })
      setFeedback('success')
    } catch {
      setFeedback('danger')
    }
  }

  return (
    <PageShell className={styles.page}>
      <PageHeader
        title="培训"
        description="循序渐进的实验课程、理论测验与靶场实操训练。"
        illustration={<EditorialPlate aspect="20/13" slot="module-training" />}
        actions={
          <div className={styles.actions}>
            {isTeacher && (
              <ActionLink icon={<Plus size={16} />} shape="pill" tone="primary" to="/training/courses/new">
                新建课程
              </ActionLink>
            )}
            {overview.data && (
              <ActionButton
                shape="pill"
                icon={<CalendarCheck size={16} />}
                loadingLabel="签到中"
                disabled={overview.data.checkedInToday}
                onClick={checkIn}
              >
                {overview.data.checkedInToday ? '今日已签到' : '今日签到'}
              </ActionButton>
            )}
          </div>
        }
      />
      {feedback && (
        <InlineFeedback tone={feedback}>
          {feedback === 'success' ? '今日签到已记录。' : '签到失败，请稍后重试。'}
        </InlineFeedback>
      )}
      <div className={styles.overview}>
        <SurfaceCard aria-label={learning ? '继续学习' : '精选课程'} className={styles.panel}>
          <SectionHeader title={learning ? '继续学习' : '精选课程'} />
          {featured ? (
            <TrainingCourseCard featured course={featured} key={featured.id} />
          ) : (
            <p className={styles.emptyFeature} role="status">
              {error ? '暂时无法读取课程。' : data ? '课程发布后会出现在这里。' : '正在读取课程…'}
            </p>
          )}
        </SurfaceCard>
        <TrainingActivityPanel overview={overview.data} error={overview.error ?? accountError} guest={guest} />
      </div>
      {personal.length > 0 && (
        <SurfaceCard>
          <SectionHeader title={teaching.length ? '授课与管理' : '最近学习'} />
          <HairlineList aria-label="我的课程">
            {personal.map((course) => (
              <HairlineItem
                key={course.id}
                to={`/training/courses/${course.id}`}
                title={course.title || `课程 ${course.id}`}
                trailing={
                  <span className={styles.stamp}>
                    {courseStatusLabel(course)} · {courseProgress(course).percent}%
                  </span>
                }
              />
            ))}
          </HairlineList>
        </SurfaceCard>
      )}
      <section className={styles.catalog}>
        <SectionHeader
          title="所有课程"
          actions={
            data && (
              <span aria-live="polite" className={styles.stamp}>
                {visible.length} 门课程
              </span>
            )
          }
        />
        <FilterBar className={styles.toolbar}>
          <SearchInput
            label="搜索课程"
            onValueChange={(v) => filter('q', v)}
            placeholder="搜索课程名称、摘要或标签"
            value={query}
          />
          <SegmentedControl activeKey={scope} aria-label="课程范围" role="group" size="sm">
            {trainingScopes.map((item) => (
              <button
                aria-pressed={scope === item.id}
                className={segmentedItemClassName}
                key={item.id}
                onClick={() => filter('scope', item.id === 'all' ? '' : item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </SegmentedControl>
        </FilterBar>
        {(tags.length > 0 || tag) && (
          <div aria-label="课程标签" className={styles.tags} role="group">
            {['', ...new Set([...tags, ...(tag ? [tag] : [])])].map((value) => (
              <button
                aria-pressed={tag === value}
                className={styles.tag}
                key={value}
                onClick={() => filter('tag', value)}
                type="button"
              >
                {value || '全部标签'}
              </button>
            ))}
          </div>
        )}
        {error ? (
          <DataState description="请稍后刷新重试。" title="课程加载失败" />
        ) : !data ? (
          <DataState loading title="课程加载中" />
        ) : visible.length ? (
          <div className={styles.grid}>
            {visible.map((course) => (
              <TrainingCourseCard course={course} key={course.id} />
            ))}
          </div>
        ) : (
          <DataState
            description={courses.length ? '调整搜索、范围或标签后重试。' : '课程发布后会显示在这里。'}
            title={courses.length ? '没有符合条件的课程' : '暂无课程'}
          />
        )}
      </section>
    </PageShell>
  )
}
