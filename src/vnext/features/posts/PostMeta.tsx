import { Pin } from 'lucide-react'
import styles from './PostMeta.module.css'

const stamp = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function PostDate({ time, pinned }: { time: number; pinned?: boolean }) {
  return (
    <span className={styles.date}>
      {pinned && <span className={styles.pin}><Pin aria-hidden size={14} />置顶</span>}
      <time className={styles.stamp} dateTime={new Date(time).toISOString()}>{stamp.format(time)}</time>
    </span>
  )
}

export function PostMeta({ author, tags }: { author?: string | null; tags?: string[] | null }) {
  return (
    <span className={styles.byline}>
      <span>{author?.trim() || '平台管理员'}</span>
      {tags?.map((tag, index) => tag && (
        <span className={styles.tag} key={`${index}-${tag}`}>{tag}</span>
      ))}
    </span>
  )
}

export function Publication({
  author,
  tags,
  time,
  pinned,
}: {
  author?: string | null
  tags?: string[] | null
  time: number
  pinned?: boolean
}) {
  const topics = tags?.filter(Boolean)
  return (
    <dl className={styles.publication}>
      <div className={styles.line}>
        <dt className={styles.label}>发布</dt>
        <dd className={styles.detail}><PostDate time={time} pinned={pinned} /></dd>
      </div>
      <div className={styles.line}>
        <dt className={styles.label}>作者</dt>
        <dd className={styles.detail}>{author?.trim() || '平台管理员'}</dd>
      </div>
      {topics && topics.length > 0 && (
        <div className={styles.line}>
          <dt className={styles.label}>标签</dt>
          <dd className={styles.detail}>{topics.join(' · ')}</dd>
        </div>
      )}
    </dl>
  )
}
