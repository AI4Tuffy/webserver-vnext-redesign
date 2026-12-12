import { ChartNoAxesColumn, Grid2X2, List } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { useLocation } from 'react-router'
import {
  ActionButton,
  ActionLink,
  DataState,
  FilterBar,
  HairlineList,
  PageShell,
  PaginationBar,
  PopoverSelect,
  SearchInput,
  SegmentedControl,
  segmentedItemClassName,
  SplitWorkspace,
} from '../../shared'
import accessibility from '../../shared/Accessibility.module.css'
import { stampSubjects } from '../../shared/art/LineStamp'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import styles from './PracticeCatalog.module.css'
import { PracticeDifficultyPicker } from './PracticeDifficultyPicker'
import { PracticeEntry } from './PracticeEntry'
import { isUnauthorized } from './api/practiceApi'
import { usePracticeCatalog } from './usePracticeCatalog'

const categories = [
  { label: '全部分类', value: '' },
  ...stampSubjects.map(({ name }) => ({ label: name, value: name })),
]
type Catalog = ReturnType<typeof usePracticeCatalog>

function PracticeGuest({ returnUrl }: { returnUrl: string }) {
  return (
    <DataState
      action={
        <ActionLink to={`/account/login?returnUrl=${encodeURIComponent(returnUrl)}`} tone="primary">
          登录
        </ActionLink>
      }
      description="练习题库对已登录账户开放。登录后可以按分类和难度挑题，解题进度会计入个人练习统计。"
      spot="unlock-key"
      title="登录后查看题库"
    />
  )
}

function CategoryIndex({ catalog }: { catalog: Catalog }) {
  return (
    <div className={styles.filters}>
      <h2 className={styles.categoryTitle}>题目分类</h2>
      <a className={styles.skip} href="#exercise-results">跳到题目</a>
      <SegmentedControl
        activeKey={catalog.category}
        aria-label="题目分类"
        className={styles.categoryControl}
        keepVertical
        orientation="vertical"
        role="group"
      >
        {categories.map(({ label, value }) => (
          <button
            aria-pressed={(catalog.category ?? '') === value}
            className={segmentedItemClassName}
            key={value}
            onClick={() => catalog.setCategory(value || null)}
            type="button"
          >
            {label}
          </button>
        ))}
      </SegmentedControl>
    </div>
  )
}

function CatalogToolbar({ catalog, compact }: { catalog: Catalog; compact: boolean }) {
  return (
    <FilterBar>
      <div className={styles.searchGroup}>
        <SearchInput
          className={styles.search}
          label="搜索题目"
          placeholder="搜索题目或标签"
          value={catalog.query}
          onValueChange={catalog.search}
        />
        {catalog.data && !catalog.error && (
          <span aria-live="polite" className={styles.resultCount}>
            共 {catalog.data.total.toLocaleString('zh-CN')} 道题目
          </span>
        )}
        {catalog.isAuthenticated && (
          <ActionLink className={styles.statsLink} to="/practice/stats" tone="ghost" aria-label="练习统计" title="练习统计">
            <ChartNoAxesColumn aria-hidden size={18} />
            <span className={styles.label}>练习统计</span>
          </ActionLink>
        )}
      </div>
      <div className={styles.tools}>
        {compact && (
          <PopoverSelect
            label="题目分类"
            options={categories}
            onChange={(value) => catalog.setCategory(value || null)}
            triggerLabel={catalog.category || '全部分类'}
            value={catalog.category ?? ''}
          />
        )}
        <PracticeDifficultyPicker
          compact={compact}
          customLabel={catalog.hasExactDifficultyLevel ? undefined : catalog.customDifficulty}
          level={catalog.difficultyLevel}
          onSelect={catalog.setDifficulty}
        />
        <SegmentedControl activeKey={catalog.view} aria-label="题目显示方式" role="group" size="sm" className={styles.views}>
          {([
            ['grid', '网格', Grid2X2],
            ['list', '列表', List],
          ] as const).map(([view, label, Icon]) => (
            <button
              aria-label={label}
              aria-pressed={catalog.view === view}
              className={segmentedItemClassName}
              key={view}
              onClick={() => catalog.setView(view)}
              title={label}
              type="button"
            >
              <Icon aria-hidden size={16} />
              <span className={styles.label}>{label}</span>
            </button>
          ))}
        </SegmentedControl>
      </div>
    </FilterBar>
  )
}

function Results({ catalog }: { catalog: Catalog }) {
  const exercises = catalog.data?.items
  const page = catalog.data?.page ?? catalog.pagination.page
  const pageCount = Math.ceil((catalog.data?.total ?? 0) / catalog.pagination.pageSize)

  return (
    <section className={styles.catalog} aria-label="练习题目" id="exercise-results" tabIndex={-1}>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.24, ease: 'easeOut' }}>
        <div aria-busy={catalog.isValidating}>
          {catalog.error ? (
            <DataState error={catalog.error} description="练习题库暂时不可用，请稍后刷新。" title="题库加载失败" />
          ) : !exercises ? (
            <DataState loading title="题库加载中" />
          ) : exercises.length === 0 ? (
            <div role="status">
              <DataState spot="scan-sheet" title="没有符合条件的题目" description="调整关键词或筛选条件后重试。" />
            </div>
          ) : catalog.view === 'list' ? (
            <HairlineList aria-label="练习题目列表" data-view="list" dimSiblings={false}>
              {exercises.map((exercise) => (
                <PracticeEntry exercise={exercise} grid={false} key={exercise.id} />
              ))}
            </HairlineList>
          ) : (
            <ul aria-label="练习题目网格" className={styles.entries} data-view="grid">
              {exercises.map((exercise) => (
                <PracticeEntry exercise={exercise} grid key={exercise.id} />
              ))}
            </ul>
          )}
        </div>
      </MotionConfig>
      {!catalog.error && (
        <PaginationBar
          label="题库分页"
          page={page}
          pageCount={pageCount}
          quiet
          disabled={catalog.isValidating}
          onPageChange={catalog.pagination.setPage}
        />
      )}
    </section>
  )
}

export function PracticeBrowsePage() {
  const { pathname, search } = useLocation()
  const title = pathname.endsWith('/browse') ? '题库浏览' : '自主练习'
  useVNextPageTitle(title)
  const catalog = usePracticeCatalog()
  const compact = useMediaQuery('(max-width: 960px)')
  return (
    <PageShell className={styles.page}>
      <h1 className={accessibility.srOnly}>{title}</h1>
      {isUnauthorized(catalog.error) ? (
        <PracticeGuest returnUrl={pathname + search} />
      ) : (
        <>
          <CatalogToolbar catalog={catalog} compact={compact} />
          {catalog.hasPriorFilters && (
            <div>
              <ActionButton tone="ghost" size="sm" onClick={catalog.clearPriorFilters}>
                清除链接中的附加筛选
              </ActionButton>
            </div>
          )}
          {compact ? (
            <Results catalog={catalog} />
          ) : (
            <SplitWorkspace
              asidePosition="left"
              asideWidth="narrow"
              stickyAside={false}
              aside={<CategoryIndex catalog={catalog} />}
            >
              <Results catalog={catalog} />
            </SplitWorkspace>
          )}
        </>
      )}
    </PageShell>
  )
}
