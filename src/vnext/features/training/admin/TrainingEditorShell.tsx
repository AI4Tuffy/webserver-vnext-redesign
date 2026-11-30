import type { ReactNode } from 'react'
import { PageShell } from '../../../shared/Layout'
import { PageHeader } from '../../../shared/Primitives'
import styles from './TrainingEditorShell.module.css'

export function TrainingEditorShell({
  title,
  description,
  meta,
  actions,
  children,
}: {
  title: string
  description?: string
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <PageShell>
      <PageHeader title={title} description={description} actions={actions} density="compact" />
      {meta && <div className={styles.meta}>{meta}</div>}
      {children}
    </PageShell>
  )
}
