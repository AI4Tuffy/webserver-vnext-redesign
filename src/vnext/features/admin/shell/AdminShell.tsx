import { PanelLeft } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { ActionButton, DataState, VNextDrawer } from '../../../shared'
import { useCurrentAccount } from '../../account/useCurrentAccount'
import styles from './AdminShell.module.css'
import { adminNavigation } from './adminNavigation'

function AdminNavigation({ onNavigate }: { onNavigate?: (route: string) => void }) {
  const navigation = useRef<HTMLElement>(null)

  // 路由切换会重新挂载管理壳层。仅滚动导航本身，保证短屏也能看到当前分组。
  useLayoutEffect(() => {
    const current = navigation.current?.querySelector<HTMLElement>('[aria-current="page"]')
    const parent = navigation.current
    if (current && parent && parent.scrollHeight > parent.clientHeight) {
      const bottom = current.getBoundingClientRect().bottom - parent.getBoundingClientRect().bottom
      if (bottom > 0) parent.scrollTop += bottom + 12
    }
  }, [])

  return (
    <nav
      aria-label="管理工作台导航"
      className={styles.navigation}
      data-mobile={Boolean(onNavigate) || undefined}
      ref={navigation}
    >
      {adminNavigation.map((group) => (
        <section className={styles.group} key={group.label}>
          {group.items.length > 1 ? <h2 className={styles.groupHeading}>{group.label}</h2> : null}
          {group.items.map((item) => {
            const Icon = item.icon
            if (!item.implemented) return null
            return (
              <NavLink
                className={styles.navLink}
                key={item.id}
                onClick={(event) => {
                  if (
                    !onNavigate ||
                    event.button !== 0 ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return
                  event.preventDefault()
                  onNavigate(item.route)
                }}
                to={item.route}
              >
                <Icon aria-hidden="true" className={styles.navIcon} size={16} strokeWidth={1.65} />
                {item.label}
              </NavLink>
            )
          })}
        </section>
      ))}
    </nav>
  )
}

export function AdminShell() {
  const account = useCurrentAccount()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const wide = pathname.startsWith('/admin/teamlab') || pathname.endsWith('/teamlab')
  const [navigationOpen, setNavigationOpen] = useState(false)
  const workspace = useRef<HTMLDivElement>(null)

  if (!account.user && !account.error) {
    return <DataState description="正在确认管理权限与账户状态。" loading title="管理工作台加载中" />
  }

  if (!account.isAdmin) {
    return <DataState description="只有管理员和超级管理员可以访问平台运维数据。" title="没有管理权限" />
  }

  return (
    <div className={styles.shell} data-wide={wide || undefined}>
      <aside className={styles.sidebar}>
        <button className={styles.skip} onClick={() => workspace.current?.focus()} type="button">
          跳过管理导航
        </button>
        <AdminNavigation />
      </aside>

      <div className={styles.workspace} ref={workspace} tabIndex={-1}>
        <div className={styles.mobileContext}>
          <ActionButton
            aria-expanded={navigationOpen}
            aria-haspopup="dialog"
            aria-label="打开管理导航"
            icon={<PanelLeft aria-hidden="true" size={17} />}
            onClick={() => setNavigationOpen(true)}
            size="sm"
            tone="ghost"
            type="button"
          >
            管理导航
          </ActionButton>
        </div>
        <Outlet />
      </div>

      <VNextDrawer
        bodyPadding="none"
        onClose={() => setNavigationOpen(false)}
        open={navigationOpen}
        side="left"
        size="medium"
        title="管理工作台"
      >
        {(requestClose) => <AdminNavigation onNavigate={(route) => requestClose(() => navigate(route))} />}
      </VNextDrawer>
    </div>
  )
}
