import { Crown, UserMinus } from 'lucide-react'
import type { Ref } from 'react'
import { Link } from 'react-router'
import type { TeamInfoModel } from '@Api'
import { ActionMenu, DataState, SectionHeader, SurfaceCard } from '../../shared'
import { MemberAvatar } from './TeamAvatar'
import type { TeamConfirmation } from './TeamConfirmationDialog'
import styles from './TeamMembersPanel.module.css'

export function TeamMembersPanel({
  team,
  isCaptain,
  insights,
  sectionRef,
  onConfirm,
}: {
  team: TeamInfoModel
  isCaptain: boolean
  insights: Record<string, { directions: string[]; solvedCount?: number }>
  sectionRef: Ref<HTMLElement>
  onConfirm: (confirmation: TeamConfirmation) => void
}) {
  return (
    <section aria-label="战队成员" className={styles.roster} ref={sectionRef}>
      <SectionHeader title="战队成员" />
      {team.members?.length ? (
        <div className={styles.gallery}>
          {team.members.map((member) => {
            const name = member.userName || '未命名用户'
            const id = member.id
            const insight = id ? insights[id] : undefined
            return (
              <SurfaceCard as="article" aria-label={name} key={id ?? name} className={styles.card}>
                <div className={styles.identity}>
                  <MemberAvatar name={name} src={member.avatar} />
                  {isCaptain && id && !member.captain && (
                    <ActionMenu
                      label={`${name}的成员操作`}
                      items={[
                        {
                          label: '移交队长',
                          icon: <Crown size={15} />,
                          onSelect: () => onConfirm({ kind: 'transfer', userId: id, memberName: name }),
                        },
                        {
                          label: '移出战队',
                          icon: <UserMinus size={15} />,
                          danger: true,
                          onSelect: () => onConfirm({ kind: 'kick', userId: id, memberName: name }),
                        },
                      ]}
                    />
                  )}
                </div>
                <h3 className={styles.name}>
                  {id ? (
                    <Link className={styles.link} to={`/users/${id}`}>
                      {name}
                    </Link>
                  ) : (
                    name
                  )}
                  {member.captain && (
                    <span className={styles.role}>
                      <Crown aria-hidden size={13} />
                      队长
                    </span>
                  )}
                </h3>
                {member.bio && <p className={styles.bio}>{member.bio}</p>}
                {insight && (insight.directions.length > 0 || insight.solvedCount != null) && (
                  <div className={styles.foot}>
                    {insight.directions.length > 0 && <span>主攻：{insight.directions.join(' · ')}</span>}
                    {insight.solvedCount != null && <span>近一年解出 {insight.solvedCount} 题</span>}
                  </div>
                )}
              </SurfaceCard>
            )
          })}
        </div>
      ) : (
        <DataState title="暂无成员资料" />
      )}
    </section>
  )
}
