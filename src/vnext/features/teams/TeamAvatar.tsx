import { useState, type ReactNode } from 'react'
import type { TeamInfoModel } from '@Api'
import { TeamCrest } from '../../shared/art/TeamCrest'
import styles from './TeamAvatar.module.css'

function AvatarMedia({ src, fallback }: { src?: string | null; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false)
  if (src && !failed) return <img className={styles.image} alt="" onError={() => setFailed(true)} src={src} />
  return <>{fallback}</>
}

export function TeamAvatar({ team, large = false }: { team: TeamInfoModel; large?: boolean }) {
  return (
    <span aria-hidden="true" className={styles.avatar} data-large={large || undefined}>
      <AvatarMedia key={team.avatar} fallback={<TeamCrest seed={team.id ?? 0} large={large} />} src={team.avatar} />
    </span>
  )
}

export function MemberAvatar({ name, src }: { name?: string | null; src?: string | null }) {
  return (
    <span aria-hidden="true" className={styles.avatar} data-member>
      <AvatarMedia key={src} fallback={Array.from(name?.trim() ?? '').slice(0, 2).join('').toUpperCase() || 'YY'} src={src} />
    </span>
  )
}
