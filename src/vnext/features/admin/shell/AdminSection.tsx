import { ArrowUpRight, Menu } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { Link, matchPath, useLocation, useNavigate } from 'react-router'
import { ActionButton, SegmentedControl, segmentedItemClassName, VNextDrawer, type DrawerRequestClose } from '../../../shared'
import { isPlainClick } from '../../../shared/navigationTransition'
import type { AdminLink } from './adminNavigation'
import styles from './AdminSection.module.css'

interface AdminSectionProps {
  title: string
  mobileLabel?: string
  navigationLabel?: string
  workspaceClassName?: string
  groups: { label?: string; items: AdminLink[] }[]
  context?: ReactNode
  children: ReactNode
}

export function AdminSection({ title, mobileLabel = title, navigationLabel = title, groups, context, children, workspaceClassName }: AdminSectionProps) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const navigation = (close?: DrawerRequestClose) => (
    <nav aria-label={navigationLabel} className={styles.menu}>
      {context}
      {groups.length > 0 && <SegmentedControl aria-label={title} role="group" className={styles.links} orientation="vertical" keepVertical>
        {groups.map(({ label, items }) => (
          <Fragment key={label ?? title}>
            {label && <div className={styles.groupTitle}>{label}</div>}
            {items.map(({ label: name, route, aliases = [], current, count, countKind = 'pending', icon: Icon }) => (
              <Link
                key={name}
                aria-current={(current ?? [route, ...aliases].some(path => matchPath({ path, end: false }, pathname))) ? 'page' : undefined}
                className={segmentedItemClassName}
                to={route}
                onClick={event => {
                  if (!close || !isPlainClick(event)) return
                  event.preventDefault()
                  close(() => navigate(route))
                }}
              >
                <Icon aria-hidden size={17} strokeWidth={1.7} />
                {name}
                {count != null && (countKind === 'total' || count > 0) && (
                  <span className={styles.count} data-kind={countKind}>{count}</span>
                )}
                {!route.startsWith('/admin/') && <ArrowUpRight aria-hidden size={14} className={styles.away} />}
              </Link>
            ))}
          </Fragment>
        ))}
      </SegmentedControl>}
    </nav>
  )

  return (
    <div className={styles.section}>
      <aside className={styles.sidebar}>
        {!context && <div className={styles.title}>{title}</div>}
        {navigation()}
      </aside>
      <div className={styles.mobile}>
        <ActionButton
          aria-expanded={open}
          aria-haspopup="dialog"
          icon={<Menu aria-hidden size={16} />}
          onClick={() => setOpen(true)}
          size="sm"
          tone="ghost"
        >
          <span className={styles.caption}>{mobileLabel}</span>
        </ActionButton>
        <VNextDrawer open={open} onClose={() => setOpen(false)} side="left" size="narrow" title={title}>
          {navigation}
        </VNextDrawer>
      </div>
      <div className={[styles.workspace, workspaceClassName].filter(Boolean).join(' ')}>{children}</div>
    </div>
  )
}
