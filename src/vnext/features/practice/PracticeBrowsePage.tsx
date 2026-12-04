import { ChevronDown, Grid2X2, List } from 'lucide-react'
import { useLocation } from 'react-router'
import {
  ActionButton,
  ActionLink,
  DataState,
  FilterBar,
  HairlineList,
  PageShell,
  PaginationBar,
  SearchInput,
  SegmentedControl,
  segmentedItemClassName,
  SplitWorkspace,
  ToolbarGroup,
} from '../../shared'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import styles from './PracticeCatalog.module.css'
import { PracticeDifficultyPicker } from './PracticeDifficultyPicker'
import { isUnauthorized } from './api/practiceApi'
import { stampSubjects } from '../../shared/art/LineStamp'
import { PracticeEntry } from './PracticeEntry'
import { usePracticeCatalog } from './usePracticeCatalog'

/** 未登录时接口返回 401：说明题库需要登录，并给出带回跳地址的登录入口。 */
function PracticeGuest({ returnUrl }: { returnUrl: string }) {
  return (
    <DataState
      action={
        <ActionLink shape="pill" to={`/account/login?returnUrl=${encodeURIComponent(returnUrl)}`} tone="primary">
          登录
        </ActionLink>
      }
      description="练习题库对已登录账户开放。登录后可以按分类和难度挑题，解题进度会计入个人练习统计。"
      spot="unlock-key"
      title="登录后查看题库"
    />
  )
}

export function PracticeBrowsePage() {
  const { pathname, search } = useLocation()
  const title = pathname.endsWith('/browse') ? '题库浏览' : '自主练习'
  useVNextPageTitle(title)
  const catalog = usePracticeCatalog()
  const guest = isUnauthorized(catalog.error)
  const exercises = catalog.data?.items
  const page = catalog.data?.page ?? catalog.pagination.page
  const pageCount = Math.ceil((catalog.data?.total ?? 0) / catalog.pagination.pageSize)

  if (guest) {
    return (
      <PageShell>
        <h1 className={styles.srOnly}>{title}</h1>
        <PracticeGuest returnUrl={pathname + search} />
      </PageShell>
    )
  }

  return (
    <PageShell>
      <h1 className={styles.srOnly}>{title}</h1>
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
            <span aria-live="polite" className={styles.resultCount}>共 {catalog.data.total.toLocaleString('zh-CN')} 道题目</span>
          )}
        </div>
        <ToolbarGroup align="end">
          <PracticeDifficultyPicker
            exact={catalog.hasExactDifficultyLevel}
            level={catalog.difficultyLevel}
            onSelect={catalog.setDifficulty}
          />
          <SegmentedControl activeKey={catalog.view} aria-label="题目显示方式" role="group" size="sm">
            <button
              aria-pressed={catalog.view === 'grid'}
              className={segmentedItemClassName}
              onClick={() => catalog.setView('grid')}
              type="button"
            >
              <Grid2X2 aria-hidden="true" size={16} />
              网格
            </button>
            <button
              aria-pressed={catalog.view === 'list'}
              className={segmentedItemClassName}
              onClick={() => catalog.setView('list')}
              type="button"
            >
              <List aria-hidden="true" size={16} />
              列表
            </button>
          </SegmentedControl>
        </ToolbarGroup>
      </FilterBar>
      <div className={styles.workspace}>
        <div className={styles.catalogHeading} data-extra-filter={catalog.hasPriorFilters || undefined}>
          <h2 className={styles.desktopCategoryTitle}>题目分类</h2>
          {catalog.hasPriorFilters && (
            <ActionButton tone="ghost" size="sm" onClick={catalog.clearPriorFilters}>
              清除链接中的附加筛选
            </ActionButton>
          )}
        </div>
        <SplitWorkspace
          asidePosition="left"
          asideWidth="narrow"
          stickyAside={false}
          mobileAsideFirst
          aside={
            <div className={styles.filters}>
              <details className={styles.categoryDisclosure}>
                <summary className={styles.categoryTitle}>
                  <span>题目分类{catalog.category ? ` · ${catalog.category}` : ''}</span>
                  <ChevronDown aria-hidden="true" className={styles.disclosureIcon} size={16} />
                </summary>
              </details>
              <SegmentedControl
                activeKey={catalog.category}
                aria-label="题目分类"
                className={styles.categoryControl}
                keepVertical
                orientation="vertical"
                role="group"
              >
                <button
                  aria-pressed={!catalog.category}
                  className={segmentedItemClassName}
                  onClick={() => catalog.setCategory(null)}
                  type="button"
                >
                  全部分类
                </button>
                {stampSubjects.map(({ name: category }) => (
                  <button
                    aria-pressed={catalog.category === category}
                    className={segmentedItemClassName}
                    key={category}
                    onClick={() => catalog.setCategory(category)}
                    type="button"
                  >
                    {category}
                  </button>
                ))}
              </SegmentedControl>
            </div>
          }
        >
          <section className={styles.catalog} aria-label="练习题目">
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
        </SplitWorkspace>
      </div>
    </PageShell>
  )
}
