import { ArrowLeft } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { PageShell } from '../../../shared/Layout'
import { AdminPageHeader } from '../../admin/shared/AdminWorkbench'
import shell from '../../admin/shell/AdminSection.module.css'
import styles from './TrainingEditorShell.module.css'

export function TrainingEditorShell({
  title,
  back,
  meta,
  actions,
  children,
}: {
  title: string
  back?: { to: string; label: string }
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  const Wrapper = useParams().courseId ? Fragment : PageShell
  return (
    <Wrapper>
      {back && (
        <Link className={shell.backLink} to={back.to}>
          <ArrowLeft size={15} />
          {back.label}
        </Link>
      )}
      <AdminPageHeader title={title} actions={actions} />
      {meta && <div className={styles.meta}>{meta}</div>}
      {children}
    </Wrapper>
  )
}
