import type { ReactNode } from 'react'
import { VNextDialog } from '../../../shared/Interaction'
import { FieldMark } from '../../../shared/art/FieldMarks'
import { LineStamp } from '../../../shared/art/LineStamp'
import styles from './ChallengeDossier.module.css'
import { trackTheme, trackTone } from './challengeTracks'

export function ChallengeDossier({
  open,
  onClose,
  onAfterClose,
  title,
  category,
  points,
  solved,
  children,
}: {
  open: boolean
  onClose: () => void
  onAfterClose?: () => void
  title: string
  category?: string
  points?: number
  solved?: boolean
  children: ReactNode
}) {
  return (
    <VNextDialog
      className={styles.dialog}
      paperTransition
      onAfterClose={onAfterClose}
      onClose={onClose}
      open={open}
      title={
        <span className={styles.heading}>
          {category && <LineStamp category={category} />}
          <span className={styles.title}>{title}</span>
        </span>
      }
      headingAside={
        points != null && (
          <span className={styles.marks}>
            <span aria-label={`分值 ${points}`} className={styles.postage} role="img">
              {points}
            </span>
            {solved && <FieldMark kind="decoded" size={48} className={styles.seal} />}
          </span>
        )
      }
    >
      <div className={trackTheme} data-track={trackTone(category)}>
        {children}
      </div>
    </VNextDialog>
  )
}
