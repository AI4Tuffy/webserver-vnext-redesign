import { ArrowUpRight, Pin } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { useEffect, useMemo } from 'react'
import {
  ActionButton,
  CraftedSpot,
  DataState,
  FilterBar,
  HairlineItem,
  HairlineList,
  PageShell,
  PaginationBar,
  SearchInput,
} from '../../shared'
import { useCatalogSearchParams } from '../../shared/useCatalogSearchParams'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { PostDate, PostMeta } from './PostMeta'
import accessibility from '../../shared/Accessibility.module.css'
import styles from './PostsPage.module.css'
import { usePosts } from './postsApi'

const PAGE_SIZE = 12

export function PostsPage() {
  const { data: posts, error } = usePosts()
  const { params, updateParams, searchText } = useCatalogSearchParams()
  const query = params.get('q') ?? ''
  const keyword = query.trim().toLocaleLowerCase('zh-CN')
  const pinnedOnly = params.get('pinned') === '1'
  const requestedPage = Number(params.get('page')) || 1

  useVNextPageTitle('平台公告')

  const filtered = useMemo(
    () =>
      (posts ?? [])
        .filter(
          (post) =>
            (!pinnedOnly || post.isPinned) &&
            (!keyword ||
              [post.title, post.summary, ...(post.tags ?? [])].join(' ').toLocaleLowerCase('zh-CN').includes(keyword))
        )
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.time - a.time),
    [keyword, pinnedOnly, posts]
  )

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const page = Number.isInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1
  const pageEntries = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (!posts || page === requestedPage) return
    updateParams((next) => {
      if (Number(next.get('page')) !== requestedPage) return
      if (page === 1) next.delete('page')
      else next.set('page', String(page))
    }, { replace: true, preventScrollReset: true })
  }, [page, posts, requestedPage, updateParams])

  function changeFilter(key: 'q' | 'pinned', value = '') {
    updateParams((next) => {
      if (key === 'pinned' && next.get('pinned') !== '1') next.set('pinned', '1')
      else if (value) next.set(key, value)
      else next.delete(key)
      next.delete('page')
    }, { replace: key === 'q', preventScrollReset: true })
  }

  function changePage(value: number) {
    updateParams((next) => {
      if (value === 1) next.delete('page')
      else next.set('page', String(value))
    })
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' })
  }

  return (
    <PageShell className={styles.archive}>
      <h1 className={accessibility.srOnly}>平台公告</h1>
      <FilterBar className={styles.filters}>
        <SearchInput
          className={styles.search}
          label="搜索公告"
          onValueChange={(value) => changeFilter('q', value)}
          placeholder="搜索标题、摘要或标签"
          value={searchText}
        />
        <div className={styles.tools}>
          {posts && (
            <span aria-live="polite" className={styles.count}>
              {keyword || pinnedOnly ? `匹配 ${filtered.length} 条 · ` : ''}共 {posts.length} 条公告
            </span>
          )}
          <ActionButton
            aria-pressed={pinnedOnly}
            icon={<Pin aria-hidden size={15} />}
            onClick={() => changeFilter('pinned')}
            tone={pinnedOnly ? 'primary' : 'secondary'}
            type="button"
          >
            只看置顶
          </ActionButton>
        </div>
      </FilterBar>
      {!posts && !error ? (
        <DataState description="正在读取公告目录。" loading title="公告加载中" />
      ) : error ? (
        <DataState description="请稍后刷新重试。" error={error} title="公告加载失败" />
      ) : pageEntries.length ? (
        <MotionConfig reducedMotion="user" transition={{ duration: 0.24, ease: 'easeOut' }}>
          <HairlineList aria-label="公告目录">
            {pageEntries.map((post, index) => {
              const lead = page === 1 && index === 0 && post.isPinned && !pinnedOnly && !keyword
              return (
                <HairlineItem className={styles.entry} key={post.id} layout="position" to={`/posts/${post.id}`}>
                  <div className={styles.notice} data-featured={lead || undefined}>
                    <PostDate time={post.time} pinned={post.isPinned} />
                    <div className={styles.copy}>
                      <h2 className={styles.title}>{post.title}</h2>
                      {post.summary && <p className={styles.summary}>{post.summary}</p>}
                      <PostMeta author={post.authorName} tags={post.tags?.slice(0, 3)} />
                    </div>
                    {lead ? (
                      <CraftedSpot className={styles.plane} kind="paper-plane" />
                    ) : (
                      <ArrowUpRight aria-hidden className={styles.arrow} size={20} />
                    )}
                  </div>
                </HairlineItem>
              )
            })}
          </HairlineList>
        </MotionConfig>
      ) : (
        <DataState
          spot={keyword || pinnedOnly ? 'scan-sheet' : 'node-cursor'}
          description={keyword || pinnedOnly ? '调整关键词或置顶筛选后重试。' : '平台发布的公告将显示在这里。'}
          title={keyword || pinnedOnly ? '没有符合条件的公告' : '暂无公告'}
        />
      )}
      <PaginationBar label="公告分页" onPageChange={changePage} page={page} pageCount={pageCount} quiet />
    </PageShell>
  )
}
