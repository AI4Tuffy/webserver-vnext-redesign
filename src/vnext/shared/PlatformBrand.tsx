import { useState } from 'react'
import { Link } from 'react-router'
import styles from './PlatformBrand.module.css'

/** 折起的燕尾旗。站点上传的标志始终优先。 */
function FoldedFlag() {
  return (
    <svg aria-hidden="true" className={styles.mark} fill="currentColor" focusable="false" viewBox="0 0 32 32">
      <path d="M1 4h9l6 9.5L22 4h9L20 21v8h-8v-8Z" />
      <path className={styles.fold} d="M1 4h9l10 17-8 8v-8Z" />
    </svg>
  )
}

export function PlatformBrand({ name, logo }: { name: string; logo?: string | null }) {
  const [failed, setFailed] = useState<string>()
  const caption = name.match(/^YINYU\s+(.+)$/i)?.[1]
  return (
    <Link aria-label={name + ' 首页'} className={styles.wordmark} title={name} to="/">
      {logo && failed !== logo ? (
        <img alt="" className={styles.mark} onError={() => setFailed(logo)} src={logo} />
      ) : <FoldedFlag />}
      <strong className={styles.name}>{caption ? name.slice(0, 5) : name}</strong>
      {caption && <span className={styles.caption}>{caption}</span>}
    </Link>
  )
}
