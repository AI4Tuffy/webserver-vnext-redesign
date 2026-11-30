import { ArrowLeft, Moon, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { getPlatformName } from '@Utils/Brand'
import { useConfig } from '@Hooks/useConfig'
import { useCurrentAccount } from '../../features/account/useCurrentAccount'
import { ActionLink } from '../../shared/Interaction'
import { SegmentedControl, segmentedItemClassName } from '../../shared/SegmentedControl'
import { IconButton } from '../../shared/Toolbar'
import { ToolbarDisclosureGroup } from '../../shared/ToolbarDisclosure'
import { useVNextTheme } from '../VNextThemeProvider'
import { AccountMenu, NoticeMenu } from './PlatformMenus'
import styles from './PlatformShell.module.css'
import { isHomeSection, managementModule, parentRouteFor, publicModules } from './moduleRegistry'

export function PlatformShell() {
  const location = useLocation()
  const { config } = useConfig()
  const { theme, toggleTheme } = useVNextTheme()
  const { user, isAdmin } = useCurrentAccount()
  // 同课程内切换讲义保留章节目录。编辑页与测验仍各自拥有路由帧。
  const courseReader = location.pathname.match(/^(\/training\/courses\/\d+\/chapters)\/\d+\/?$/)?.[1]
  const routeFrameKey =
    courseReader ?? location.pathname.match(/^\/games\/\d+(?=\/)|^\/settings(?=\/|$)/)?.[0] ?? location.pathname
  const platformName = getPlatformName(config.title)
  const homeActive = isHomeSection(location.pathname, user?.userId)
  const parentRoute = parentRouteFor(location.pathname, user?.userId)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 })
  }, [location.pathname])

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#yn-main">
        跳到主要内容
      </a>
      <header className={styles.topBar}>
        <Link aria-label={`${platformName} 首页`} className={styles.wordmark} to="/">
          <strong className={styles.brandName}>{platformName}</strong>
          <span aria-hidden="true" className={styles.brandSuffix}>
            /ctf
          </span>
        </Link>

        <SegmentedControl activeKey={location.pathname} aria-label="主要模块" as="nav" className={styles.primaryNav}>
          {publicModules.map((module) =>
            module.id === 'home' ? (
              <Link
                aria-current={homeActive ? 'page' : undefined}
                className={segmentedItemClassName}
                key={module.id}
                to="/"
              >
                {module.shortLabel}
              </Link>
            ) : (
              <NavLink className={segmentedItemClassName} key={module.id} to={module.route}>
                {module.shortLabel}
              </NavLink>
            )
          )}
          {isAdmin ? (
            <NavLink className={segmentedItemClassName} to={managementModule.route}>
              {managementModule.shortLabel}
            </NavLink>
          ) : null}
        </SegmentedControl>
        <ToolbarDisclosureGroup className={styles.accountTools}>
          <IconButton
            label={theme === 'light' ? '切换夜间主题' : '切换日间主题'}
            tone="ghost"
            onClick={toggleTheme}
            type="button"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </IconButton>
          <NoticeMenu />
          <AccountMenu user={user} />
        </ToolbarDisclosureGroup>
      </header>

      <main className={styles.main} id="yn-main" tabIndex={-1}>
        <div className={styles.routeFrame} key={routeFrameKey}>
          {parentRoute ? (
            <nav aria-label="返回上级页面" className={styles.backBar}>
              <ActionLink icon={<ArrowLeft aria-hidden="true" size={16} />} shape="pill" size="sm" to={parentRoute.to}>
                {parentRoute.label}
              </ActionLink>
            </nav>
          ) : null}
          <Outlet />
        </div>
      </main>
    </div>
  )
}
