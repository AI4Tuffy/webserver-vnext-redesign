import styles from './AdminTable.module.css'
import { formatAdminDate } from './adminFormat'

export function TableText({ value }: { value?: string | null }) {
  return (
    <span className={styles.truncate} title={value || undefined}>
      {value || '—'}
    </span>
  )
}

export function TableDate({ value }: { value?: number | null }) {
  return value ? <time className={styles.date}>{formatAdminDate(value, false)}</time> : <>—</>
}
