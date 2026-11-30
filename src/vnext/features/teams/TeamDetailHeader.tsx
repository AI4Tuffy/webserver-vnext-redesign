import { Crown, LockKeyhole, LogOut, UsersRound } from 'lucide-react'
import type { Ref } from 'react'
import type { TeamInfoModel } from '@Api'
import { ActionMenu, StatusBadge, SurfaceCard } from '../../shared'
import { TeamAvatar } from './TeamAvatar'
import styles from './TeamDetailHeader.module.css'

export function TeamDetailHeader({
  team,
  isMember,
  isCaptain,
  onLeave,
  titleRef,
}: {
  team: TeamInfoModel
  isMember: boolean
  isCaptain: boolean
  onLeave: () => void
  titleRef: Ref<HTMLHeadingElement>
}) {
  return (
    <SurfaceCard as="div">
      <header className={styles.identity}>
        <TeamAvatar large team={team} />
        <div className={styles.copy}>
          <h2 className={styles.teamName} tabIndex={-1} ref={titleRef}>
            {team.name || `战队 ${team.id}`}
          </h2>
          {team.bio && <p className={styles.bio}>{team.bio}</p>}
          <div className={styles.meta}>
            <span className={styles.count}>
              <UsersRound aria-hidden="true" size={14} />
              {team.members?.length ?? 0} 名成员
            </span>
            {isMember && (
              <StatusBadge icon={isCaptain && <Crown size={13} />}>{isCaptain ? '队长' : '成员'}</StatusBadge>
            )}
            {team.locked && <StatusBadge icon={<LockKeyhole size={12} />}>已锁定</StatusBadge>}
          </div>
        </div>
        {isMember && !isCaptain && (
          <ActionMenu
            label="战队操作"
            items={[{ label: '退出战队', icon: <LogOut size={16} />, danger: true, onSelect: onLeave }]}
          />
        )}
      </header>
    </SurfaceCard>
  )
}
