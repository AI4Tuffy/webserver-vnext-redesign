import { type ComponentProps, type ReactNode } from 'react'
import {
  ActionButton,
  CursorPaginationBar,
  DataState,
  DataTable,
  DetailDrawer,
  EditorActionBar,
  EditorSection,
  FilterBar,
  IconButton,
  InlineFeedback,
  PageHeader,
  PageShell,
  PaginationBar,
  ResourceMeter,
  SearchInput,
  SelectField,
  SpecItem,
  SpecStrip,
  StatusBadge,
  ToolbarGroup,
  type ColumnVisibility,
  type ColumnWidth,
  type DataColumn,
} from '../../../shared'
import { errorMessage } from '../../../shared/errors'
import { useMediaQuery } from '../../../shared/useMediaQuery'
import styles from './AdminWorkbench.module.css'

export type AdminStatusTone = 'danger' | 'info' | 'neutral' | 'success' | 'warning'
export type AdminColumnWidth = ColumnWidth
export type AdminColumnVisibility = ColumnVisibility
export type AdminDataColumn<T> = DataColumn<T>

export function AdminIconAction({
  danger,
  ...props
}: Omit<ComponentProps<typeof IconButton>, 'size' | 'tone' | 'shape' | 'className'> & { danger?: boolean }) {
  return (
    <IconButton
      {...props}
      className={styles.iconAction}
      data-danger={danger || undefined}
      shape="rounded"
      size="sm"
      tone="ghost"
    />
  )
}

/** 在单元格中合并窄屏原本可见的辅助列，保留末列的状态或操作和共享表格键盘行为。 */
export function AdminListTable<T>(props: Parameters<typeof DataTable<T>>[0]) {
  const narrow = useMediaQuery('(max-width: 700px)')
  if (!narrow) return <DataTable {...props} />

  const visible = props.columns.filter((column) => !column.visibility || column.visibility === 'always')
  const [first, ...rest] = visible
  if (!first) return <DataTable {...props} />

  const trailing =
    rest.find((column) => column.id === 'action' || column.id === 'actions') ??
    rest.find((column) => column.id === 'status')
  const details = rest.filter((column) => column !== trailing)
  const identity: AdminDataColumn<T> = {
    ...first,
    width: 'medium',
    render: (row) => (
      <div className={styles.mobileIdentity}>
        {first.render(row)}
        {details.length ? (
          <div className={styles.mobileDetails}>
            {details.map((column) => (
              <div key={column.id} className={styles.mobileField}>
                <span className={styles.mobileLabel}>{column.header}</span>
                {column.render(row)}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    ),
  }
  return <DataTable {...props} columns={trailing ? [identity, { ...trailing, width: 'compact' }] : [identity]} />
}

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
  return (
    <PageHeader
      actions={actions}
      border={false}
      density="compact"
      description={description}
      eyebrow={eyebrow}
      title={title}
    />
  )
}

/** 无数据时替换列表，刷新失败时保留上次读数并明确来源。 */
export function AdminLoadError({
  title,
  error,
  cached,
  inline,
  retry,
  spot = 'scan-sheet',
}: {
  title: string
  error: unknown
  cached?: boolean
  inline?: boolean
  retry?: () => unknown
  spot?: 'scan-sheet' | 'node-cursor'
}) {
  if (!error) return null
  const description = errorMessage(error, '请稍后重试。')
  const action = retry ? (
    <ActionButton onClick={() => retry()} size="sm" type="button">
      重试
    </ActionButton>
  ) : undefined
  if (!cached && !inline) return <DataState action={action} description={description} spot={spot} title={title} />
  return (
    <InlineFeedback tone="danger">
      <div className={styles.staleNotice}>
        <span>
          {title}
          {cached ? '，当前显示上次读取的数据。' : '。'}
          {description}
        </span>
        {action}
      </div>
    </InlineFeedback>
  )
}

export {
  CursorPaginationBar,
  DataTable,
  DetailDrawer,
  EditorActionBar as AdminEditorActionBar,
  EditorSection as AdminEditorSection,
  FilterBar as FilterToolbar,
  PageShell,
  PaginationBar,
  ResourceMeter,
  SearchInput,
  SelectField,
  SpecItem as MetricItem,
  SpecStrip as MetricStrip,
  StatusBadge,
  ToolbarGroup,
}
