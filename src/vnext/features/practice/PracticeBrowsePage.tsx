import {
  ArrowUpRight,
  Binary,
  Blocks,
  Braces,
  Check,
  ChevronDown,
  CircuitBoard,
  Cpu,
  FileSearch,
  Globe2,
  Grid2X2,
  KeyRound,
  Layers,
  List,
  type LucideIcon,
  Radar,
  Search,
  Shield,
  Smartphone,
  Terminal,
} from 'lucide-react'
import { Link, useLocation } from 'react-router'
import {
  ActionButton,
  ActionLink,
  DataState,
  FilterBar,
  HairlineItem,
  HairlineList,
  PageShell,
  PaginationBar,
  SearchInput,
  SegmentedControl,
  segmentedItemClassName,
  SplitWorkspace,
  StatusBadge,
  ToolbarGroup,
} from '../../shared'
import { LineSpot, type LineSpotName } from '../../shared/art/spot'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import styles from './PracticeCatalog.module.css'
import { PracticeDifficultyPicker } from './PracticeDifficultyPicker'
import { isUnauthorized, type ExerciseInfoDto } from './api/practiceApi'
import { practiceDifficultyLevels, usePracticeCatalog } from './usePracticeCatalog'

const categories: { name: string; Icon: LucideIcon; mark: LineSpotName }[] = [
  { name: 'Web', Icon: Globe2, mark: 'web' },
  { name: 'Pwn', Icon: Terminal, mark: 'pwn' },
  { name: 'Reverse', Icon: Binary, mark: 'reverse' },
  { name: 'Crypto', Icon: KeyRound, mark: 'crypto' },
  { name: 'Misc', Icon: Blocks, mark: 'misc' },
  { name: 'Forensics', Icon: FileSearch, mark: 'forensics' },
  { name: 'Mobile', Icon: Smartphone, mark: 'mobile' },
  { name: 'Blockchain', Icon: Layers, mark: 'blockchain' },
  { name: 'Hardware', Icon: CircuitBoard, mark: 'hardware' },
  { name: 'PPC', Icon: Braces, mark: 'ppc' },
  { name: 'AI', Icon: Cpu, mark: 'ai' },
  { name: 'Pentest', Icon: Shield, mark: 'pentest' },
  { name: 'OSINT', Icon: Search, mark: 'osint' },
  { name: 'IR', Icon: Radar, mark: 'ir' },
]

const numberFormat = new Intl.NumberFormat('zh-CN')

/** 题目题跋：解出人数与通过率，均来自列表接口；没有提交时不显示比例。 */
function exerciseColophon({ acceptedCount, submissionCount }: ExerciseInfoDto) {
  const solvers = acceptedCount > 0 ? `${numberFormat.format(acceptedCount)} 人解出` : '暂无人解出'
  if (!(submissionCount > 0)) return solvers
  return `${solvers} · 通过率 ${Math.round((acceptedCount / submissionCount) * 100)}%`
}

function PracticeEntry({ exercise, grid }: { exercise: ExerciseInfoDto; grid: boolean }) {
  const icon = categories.find(({ name }) => name === exercise.category)?.mark ?? 'misc'
  const level = practiceDifficultyLevels.find(({ values }) => values.includes(exercise.difficulty ?? ''))
  const meta = [exercise.category, level?.label ?? exercise.difficulty].filter(Boolean).join(' · ')
  const to = `/practice/challenge/${exercise.id}`
  const badge = exercise.solved ? (
    <StatusBadge tone="success" icon={<Check aria-hidden="true" size={12} />}>已完成</StatusBadge>
  ) : undefined
  const colophon = <span className={styles.colophonText}>{exerciseColophon(exercise)}</span>

  if (!grid) {
    return (
      <HairlineItem
        to={to}
        title={<span className={styles.listTitle}><LineSpot className={styles.listMark} icon={icon} />{exercise.title}</span>}
        summary={colophon}
        meta={meta}
        trailing={badge}
      />
    )
  }

  return (
    <li>
      <Link className={styles.entryLink} to={to}>
        <div className={styles.entryHeader}>
          <LineSpot className={styles.entryMark} icon={icon} />
          <span className={styles.entryMeta}>{meta}</span>
          {badge ?? <ArrowUpRight aria-hidden="true" className={styles.entryArrow} size={16} />}
        </div>
        <h2 className={styles.entryTitle}>{exercise.title}</h2>
        <div className={styles.entryColophon}>{colophon}</div>
      </Link>
    </li>
  )
}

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
        <SearchInput
          className={styles.search}
          label="搜索题目"
          placeholder="搜索题目或标签"
          value={catalog.query}
          onValueChange={catalog.search}
        />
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
            <h2 className={styles.desktopCategoryTitle}>题目分类</h2>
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
                <Grid2X2 aria-hidden="true" size={17} />
                全部分类
              </button>
              {categories.map(({ name: category, Icon }) => (
                <button
                  aria-pressed={catalog.category === category}
                  className={segmentedItemClassName}
                  key={category}
                  onClick={() => catalog.setCategory(category)}
                  type="button"
                >
                  <Icon aria-hidden="true" size={17} />
                  {category}
                </button>
              ))}
            </SegmentedControl>
          </div>
        }
      >
        <section className={styles.catalog} aria-label="练习题目">
          {catalog.hasPriorFilters ? (
            <div>
              <ActionButton tone="ghost" size="sm" onClick={catalog.clearPriorFilters}>
                清除链接中的附加筛选
              </ActionButton>
            </div>
          ) : null}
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
    </PageShell>
  )
}
