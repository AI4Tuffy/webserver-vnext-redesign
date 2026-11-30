import { Pin } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import {
  ActionButton,
  DataState,
  FilterBar,
  HairlineItem,
  HairlineList,
  PageHeader,
  PageShell,
  PaginationBar,
  SearchInput,
} from '../../shared'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { PinnedBadge, PostMeta } from './PostMeta'
import styles from './PostsPage.module.css'
import { usePosts } from './postsApi'

const PAGE_SIZE = 12

export function PostsPage() {
  const { data: posts, error } = usePosts()
  const [params, setParams] = useSearchParams()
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
    const next = new URLSearchParams(params)
    if (page === 1) next.delete('page')
    else next.set('page', String(page))
    setParams(next, { replace: true, preventScrollReset: true })
  }, [page, params, posts, requestedPage, setParams])

  function changeFilter(key: 'q' | 'pinned', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next, { replace: key === 'q', preventScrollReset: true })
  }

  function changePage(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('page')
    else next.set('page', String(value))
    setParams(next)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' })
  }

  return (
    <PageShell className={styles.archive}>
      <PageHeader
        placement="module"
        title="平台公告"
        actions={
          posts && (
            <span aria-live="polite" className={styles.count}>
              {keyword || pinnedOnly ? `匹配 ${filtered.length} 条 · ` : ''}共 {posts.length} 条公告
            </span>
          )
        }
      />
      <FilterBar className={styles.filters}>
        <SearchInput
          className={styles.search}
          label="搜索公告"
          onValueChange={(value) => changeFilter('q', value)}
          placeholder="搜索标题、摘要或标签"
          value={query}
        />
        <ActionButton
          aria-pressed={pinnedOnly}
          icon={<Pin aria-hidden size={15} />}
          onClick={() => changeFilter('pinned', pinnedOnly ? '' : '1')}
          shape="pill"
          tone={pinnedOnly ? 'primary' : 'secondary'}
          type="button"
        >
          只看置顶
        </ActionButton>
      </FilterBar>
      {!posts && !error ? (
        <DataState description="正在读取公告目录。" loading title="公告加载中" />
      ) : error ? (
        <DataState description="请稍后刷新重试。" error={error} title="公告加载失败" />
      ) : pageEntries.length ? (
        <HairlineList aria-label="公告目录">
          {pageEntries.map((post) => (
            <HairlineItem
              key={post.id}
              to={`/posts/${post.id}`}
              title={
                <div className={styles.titleLine}>
                  <h2 className={styles.title}>{post.title}</h2>
                  {post.isPinned && <PinnedBadge />}
                </div>
              }
              summary={post.summary && <span className={styles.summary}>{post.summary}</span>}
              meta={<PostMeta author={post.authorName} tags={post.tags?.slice(0, 3)} time={post.time} />}
            />
          ))}
        </HairlineList>
      ) : (
        <DataState
          description={query || pinnedOnly ? '调整关键词或置顶筛选后重试。' : '平台发布的公告将显示在这里。'}
          title={query || pinnedOnly ? '没有符合条件的公告' : '暂无公告'}
        />
      )}
      <PaginationBar label="公告分页" onPageChange={changePage} page={page} pageCount={pageCount} quiet />
    </PageShell>
  )
}
