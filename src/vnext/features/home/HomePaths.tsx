import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { PathMark } from '../../shared/art/PathMark'
import styles from './HomePaths.module.css'

const paths = [
  { to: '/training', icon: 'read', title: '培训课程', description: '按章节学习，用随堂实验验证想法。' },
  { to: '/practice', icon: 'practice', title: '自主练习', description: '挑选一个方向，独立解题，查看解题记录。' },
  { to: '/teams', icon: 'collaborate', title: '战队协作', description: '创建或加入战队，和队友分工参赛。' },
] as const

export function HomePaths() {
  return (
    <nav aria-label="学习与参赛" className={styles.paths}>
      {paths.map(({ to, icon, title, description }) => (
        <Link className={styles.path} key={to} to={to}>
          <PathMark kind={icon} className={styles.icon} />
          <span className={styles.title}>{title} <ArrowUpRight className={styles.arrow} aria-hidden size={20} /></span>
          <span className={styles.text}>{description}</span>
        </Link>
      ))}
    </nav>
  )
}
