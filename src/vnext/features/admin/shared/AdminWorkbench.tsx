import { type ComponentProps, type ReactNode } from 'react'
import {
  CursorPaginationBar,
  DataTable,
  DetailDrawer,
  EditorActionBar,
  EditorSection,
  FilterBar,
  PageHeader,
  PaginationBar,
  ResourceMeter,
  SpecItem,
  SpecStrip,
  StatusBadge,
  ToolbarGroup,
  type ColumnVisibility,
  type ColumnWidth,
  type DataColumn,
} from '../../../shared'
import styles from './AdminWorkbench.module.css'

export type AdminStatusTone = 'danger' | 'info' | 'neutral' | 'success' | 'warning'
export type AdminColumnWidth = ColumnWidth
export type AdminColumnVisibility = ColumnVisibility
export type AdminDataColumn<T> = DataColumn<T>

/** 后台统一页头：收编进 shared/PageHeader，保持 compact 工程密度与可选 eyebrow。 */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return <PageHeader border={false} actions={actions} density="compact" description={description} eyebrow={eyebrow} title={title} />
}

export function AdminDangerRow({ title, description, children }: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className={styles.dangerRow}>
      <div>
        <strong>{title}</strong>
        <p className={styles.dangerCopy}>{description}</p>
      </div>
      <ToolbarGroup>{children}</ToolbarGroup>
    </div>
  )
}

export {
  CursorPaginationBar,
  DataTable,
  DetailDrawer,
  EditorActionBar as AdminEditorActionBar,
  EditorSection as AdminEditorSection,
  PaginationBar,
  ResourceMeter,
  SpecItem as MetricItem,
  StatusBadge,
  ToolbarGroup,
}

export function MetricStrip(props: ComponentProps<typeof SpecStrip>) {
  return <SpecStrip ruled={false} {...props} />
}

export function FilterToolbar({ children }: { children: ReactNode }) {
  return <FilterBar className={styles.filters}>{children}</FilterBar>
}
