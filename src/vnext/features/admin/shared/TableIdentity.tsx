import type { ReactNode } from 'react'
import styles from './TableIdentity.module.css'

export function TableIdentity({ title, detail }: { title: string; detail?: ReactNode }) {
  return (
    <div className={styles.identity}>
      <strong className={styles.title} title={title}>{title}</strong>
      {detail && <span className={styles.detail} title={typeof detail === 'string' ? detail : undefined}>{detail}</span>}
    </div>
  )
}
