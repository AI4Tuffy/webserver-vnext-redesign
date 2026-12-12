import { ArrowLeft, Menu, Moon, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { getPlatformName } from '@Utils/Brand'
import { useConfig } from '@Hooks/useConfig'
import { useCurrentAccount } from '../../features/account/useCurrentAccount'
import { ActionLink } from '../../shared/Interaction'
import { PlatformBrand } from '../../shared/PlatformBrand'
import { SegmentedControl, segmentedItemClassName } from '../../shared/SegmentedControl'
import { IconButton } from '../../shared/Toolbar'
import { ToolbarDisclosure, ToolbarDisclosureGroup } from '../../shared/ToolbarDisclosure'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { useVNextTheme } from '../VNextThemeProvider'
import { AccountMenu, NoticeMenu } from './PlatformMenus'
import styles from './PlatformShell.module.css'
import { isHomeSection, managementModule, parentRouteFor, publicModules } from './moduleRegistry'

function ModuleNav({ admin, home, close }: { admin: boolean; home: boolean; close?: () => void }) {
  const { pathname } = useLocation()
  const modules = admin ? [...publicModules, managementModule] : publicModules
  return (
    <SegmentedControl
      activeKey={pathname}
      aria-label="主要模块"
      as="nav"
      className={close ? styles.mobileNav : styles.primaryNav}
      keepVertical={Boolean(close)}
      orientation={close ? 'vertical' : 'horizontal'}
    >
      {modules.map((module) => module.id === 'home' ? (
        <Link
          aria-current={home ? 'page' : undefined}
          className={segmentedItemClassName}
          key={module.id}
          onClick={close}
          to="/"
        >
          {module.shortLabel}
        </Link>
      ) : (
        <NavLink className={segmentedItemClassName} key={module.id} onClick={close} to={module.route}>
          {close ? module.label : module.shortLabel}
        </NavLink>
      ))}
    </SegmentedControl>
  )
}

export function PlatformShell() {
  const location = useLocation()
  const { config } = useConfig()
  const { theme, toggleTheme } = useVNextTheme()
  const { user, isAdmin } = useCurrentAccount()
  const compact = useMediaQuery('(max-width: 920px)')
  // 同课程内切换讲义保留章节目录。编辑页与测验仍各自拥有路由帧。
  const courseReader = location.pathname.match(/^(\/training\/courses\/\d+\/chapters)\/\d+\/?$/)?.[1]
  const routeFrameKey =
    courseReader ?? location.pathname.match(/^\/games\/\d+(?=\/)|^\/settings(?=\/|$)/)?.[0] ?? location.pathname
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
        <div className={styles.barInner}>
          <PlatformBrand logo={config.logoUrl} name={getPlatformName(config.title)} />
          {!compact && <ModuleNav admin={isAdmin} home={homeActive} />}
          <ToolbarDisclosureGroup className={styles.accountTools}>
            <IconButton
              label={theme === 'light' ? '切换夜间主题' : '切换日间主题'}
              tone="ghost"
              onClick={toggleTheme}
              type="button"
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </IconButton>
            <NoticeMenu />
            <AccountMenu user={user} />
            {compact && (
              <ToolbarDisclosure icon={<Menu size={20} />} label="模块导航" wide>
                {(close) => <ModuleNav admin={isAdmin} close={close} home={homeActive} />}
              </ToolbarDisclosure>
            )}
          </ToolbarDisclosureGroup>
        </div>
      </header>

      <main className={styles.main} id="yn-main" tabIndex={-1}>
        <div className={styles.routeFrame} key={routeFrameKey}>
          {parentRoute ? (
            <nav aria-label="返回上级页面" className={styles.backBar}>
              <ActionLink icon={<ArrowLeft aria-hidden="true" size={16} />} size="sm" to={parentRoute.to} tone="ghost">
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
