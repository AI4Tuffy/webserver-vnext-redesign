import { ChevronDown } from 'lucide-react'
import { memo, useRef, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import type { PostDetailModel } from '@Api'
import { PageShell } from '../../shared/Layout'
import { MarkdownContent, type MarkdownOutlineItem } from '../../shared/MarkdownContent'
import { DataState, PageHeader } from '../../shared/Primitives'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { useReadingSections } from '../../shared/useReadingSections'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import styles from './PostDetailPage.module.css'
import { Publication } from './PostMeta'
import { usePost } from './postsApi'

function ReaderOutline({ items, active }: { items: MarkdownOutlineItem[]; active?: string }) {
  const wide = useMediaQuery('(min-width: 981px)')
  const { pathname, search } = useLocation()

  return (
    <aside className={styles.rail}>
      <details className={styles.outline} open={wide}>
        <summary className={styles.toggle}>
          本文目录
          <ChevronDown aria-hidden className={styles.chevron} size={16} />
        </summary>
        <nav aria-label="本文目录" className={styles.links}>
          {items.map(({ id, label, level }) => (
            <Link
              aria-current={active === id ? 'location' : undefined}
              className={styles.link}
              data-level={level}
              key={id}
              preventScrollReset
              to={{ pathname, search, hash: '#' + id }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </details>
    </aside>
  )
}

function PostReader({
  post,
  outline,
  children,
}: {
  post: PostDetailModel
  outline: MarkdownOutlineItem[]
  children: ReactNode
}) {
  const article = useRef<HTMLElement>(null)
  const active = useReadingSections(article, outline, post.id, true)

  return (
    <div className={styles.reader} data-outlined={outline.length > 0 || undefined}>
      <div className={styles.masthead}>
        <PageHeader border={false} title={post.title} />
        {post.summary && <p className={styles.summary}>{post.summary}</p>}
      </div>
      <Publication author={post.authorName} pinned={post.isPinned} tags={post.tags} time={post.time} />
      {outline.length > 0 && <ReaderOutline items={outline} active={active} />}
      <article aria-label="公告正文" className={styles.article} ref={article}>
        {children}
      </article>
    </div>
  )
}

// 锚点切换时保留 Markdown 节点，避免目录观察器与键盘焦点指向已替换的标题。
const PostContent = memo(function PostContent({ post }: { post: PostDetailModel }) {
  return (
    <MarkdownContent
      source={post.content}
      renderLayout={(body, outline) => (
        <PostReader post={post} outline={outline}>{body}</PostReader>
      )}
    />
  )
})

export function PostDetailPage() {
  const { postId = '' } = useParams()
  const { data: post, error } = usePost(postId, Boolean(postId))
  useVNextPageTitle(post?.title || '公告详情')

  if (error || !post) {
    return (
      <PageShell variant="reading">
        {error ? (
          <DataState description="公告不存在或暂时无法访问。" error={error} title="公告加载失败" />
        ) : (
          <DataState description="正在读取正文。" loading title="公告加载中" />
        )}
      </PageShell>
    )
  }

  return (
    <PageShell className={styles.page} key={postId}>
      <PostContent post={post} />
    </PageShell>
  )
}
