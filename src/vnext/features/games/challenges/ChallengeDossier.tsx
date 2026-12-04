import type { ReactNode } from 'react'
import { VNextDialog } from '../../../shared/Interaction'
import { LineStamp } from '../../../shared/art/LineStamp'
import { trackTheme, trackTone } from './challengeTracks'
import styles from './ChallengeDossier.module.css'

export function ChallengeDossier({ open, onClose, title, category, children }: {
  open: boolean
  onClose: () => void
  title: string
  category?: string
  children: ReactNode
}) {
  const track = trackTone(category)
  return (
    <VNextDialog
      className={styles.dialog}
      eyebrow={category && (
        <span className={`${styles.imprint} ${trackTheme}`} data-track={track}>
          <LineStamp category={category} size="sm" />
          <span className={styles.subject}>{category.toUpperCase()}</span>
        </span>
      )}
      onClose={onClose}
      open={open}
      title={<span className={styles.title}>{title}</span>}
    >
      <div className={trackTheme} data-track={track}>{children}</div>
    </VNextDialog>
  )
}
