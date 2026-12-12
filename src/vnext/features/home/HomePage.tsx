import { ArrowRight, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { AccountSummaryContinueItemModel } from '@Api'
import { ActionLink, DataState, EditorialPlate, PageHeader, PageShell } from '../../shared'
import { safeReturnUrl } from '../../shared/urls'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { useCurrentAccount } from '../account/useCurrentAccount'
import { HomeFootprint } from './HomeFootprint'
import { HomeHeroArt } from './HomeHeroArt'
import { HomePaths } from './HomePaths'
import { HomeRecentProjects } from './HomeRecentProjects'
import styles from './HomePage.module.css'
import { quoteForDate } from './dailyQuote'
import { useHomeAccountSummary } from './homeApi'
import { greetingFor, greetingSize } from './homeGreeting'

function HomeLandscape() {
  const [edition, setEdition] = useState(0)
  return (
    <EditorialPlate alt="从采样到夺旗" aspect="auto" className={styles.plate} framed={false} slot="home-hero">
      <HomeHeroArt edition={edition} />
      <button
        aria-label="重播插画：从采样到夺旗"
        className={styles.replay}
        onClick={() => setEdition((n) => n + 1)}
        title="重播插画"
        type="button"
      >
        <RotateCcw aria-hidden size={16} />
      </button>
    </EditorialPlate>
  )
}

function VisitorHome() {
  return (
    <>
      <div className={styles.welcome}>
        <PageHeader
          actions={
            <>
              <ActionLink tone="primary" to="/games">浏览赛事 <ArrowRight aria-hidden size={16} /></ActionLink>
              <ActionLink to="/account/login?returnUrl=%2F">登录平台</ActionLink>
            </>
          }
          border={false}
          description="跟着课程读懂网络安全原理，在题库里动手验证，再和队友一起参加夺旗赛。"
          illustration={<HomeLandscape />}
          title={<>从一道题开始，<br />走进 CTF 赛场。</>}
        />
      </div>
      <HomePaths />
    </>
  )
}

function ResumeLink({ item }: { item: AccountSummaryContinueItemModel & { route: string } }) {
  const label = item.kind === 'training' ? '继续学习' : item.kind === 'practice' ? '继续练习' : '继续上次的进度'
  return (
    <Link className={styles.resume} to={item.route}>
      <span className={styles.continue}>{label} <ArrowRight aria-hidden size={16} /></span>
      {item.title && (
        <span className={styles.destination}>
          <strong className={styles.project}>{item.title}</strong>
          {item.subtitle && <span className={styles.chapter}>{item.subtitle}</span>}
        </span>
      )}
    </Link>
  )
}

function PersonalHome({ name, userId }: { name: string; userId?: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const summary = useHomeAccountSummary(true)
  const item = summary.data?.continueItems
    ?.map((entry) => ({ ...entry, route: safeReturnUrl(entry.route, '') }))
    .find(({ route }) => route)
  const title = greetingFor(now.getHours()) + '，' + name
  const quote = quoteForDate(now)

  return (
    <>
      <div className={styles.greeting} data-size={greetingSize(title)}>
        <PageHeader
          actions={item ? <ResumeLink item={item} /> : null}
          border={false}
          description={
            <span className={styles.quote}>
              <span>{quote.text}</span>
              <cite className={styles.source}>—— {quote.source}</cite>
            </span>
          }
          illustration={<HomeLandscape />}
          title={title}
        />
      </div>
      <div className={styles.dashboard}>
        <HomeRecentProjects userId={userId} />
        <HomeFootprint userId={userId} />
      </div>
    </>
  )
}

export function HomePage() {
  const account = useCurrentAccount()
  useVNextPageTitle(account.user ? '个人主页' : '首页')

  return (
    <PageShell className={styles.page}>
      {account.user ? (
        <PersonalHome key={account.user.userId} name={account.user.userName?.trim() || '当前用户'} userId={account.user.userId} />
      ) : account.isLoading ? (
        <DataState loading title="正在加载个人主页" />
      ) : (
        <VisitorHome />
      )}
    </PageShell>
  )
}
