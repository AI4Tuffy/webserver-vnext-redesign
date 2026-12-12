import { Plus, Search } from 'lucide-react'
import { HairlineItem, HairlineList, PageHeader } from '../../shared'
import { CraftedSpot } from '../../shared/art/CraftedSpot'
import { TeamOperationsArt } from './TeamOperationsArt'
import styles from './TeamsPage.module.css'
import type { TeamEntryAction } from './teamTypes'

const entryActions = [
  { id: 'search', label: '搜索公开战队', icon: <Search aria-hidden size={22} /> },
  { id: 'code', label: '邀请码加入', icon: <CraftedSpot kind="paper-plane" className={styles.plane} /> },
  { id: 'create', label: '创建战队', icon: <Plus aria-hidden size={23} /> },
] as const

export function TeamEntry({ onAction }: { onAction?: (action: TeamEntryAction) => void }) {
  return (
    <div className={styles.entry}>
      <PageHeader
        border={false}
        title="组建或加入战队"
        description={onAction
          ? '你还没有加入战队。可以申请加入公开战队，使用队长发来的邀请码，或组建自己的队伍。'
          : '登录后可以申请加入公开战队，使用队长发来的邀请码，或组建自己的队伍。'}
        illustration={<TeamOperationsArt />}
        actions={
          <HairlineList aria-label="选择组队方式" className={styles.choices}>
            {entryActions.map(({ id, label, icon }) => (
              <HairlineItem
                key={id}
                onClick={onAction && (() => onAction(id))}
                title={<span className={styles.choice}><span className={styles.mark}>{icon}</span>{label}</span>}
                to={onAction ? undefined : `/account/login?returnUrl=${encodeURIComponent(`/teams?action=${id}`)}`}
              />
            ))}
          </HairlineList>
        }
      />
    </div>
  )
}
