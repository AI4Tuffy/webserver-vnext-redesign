import { ClipboardCheck, LockKeyhole, LogOut, Plus, Search, Settings2, Ticket, UserPlus } from 'lucide-react'
import type { TeamInfoModel } from '@Api'
import { ActionButton, ActionMenu, PageHeader } from '../../shared'
import { PopoverSelect } from '../../shared/PopoverSelect'
import { TeamAvatar } from './TeamAvatar'
import styles from './TeamDetailHeader.module.css'
import type { useTeamWorkspaceController } from './useTeamWorkspaceController'

export function TeamDetailHeader({
  team,
  controller: c,
  matchCount,
  solvedCount,
}: {
  team: TeamInfoModel
  controller: ReturnType<typeof useTeamWorkspaceController>
  matchCount?: number
  solvedCount?: number
}) {
  const choices = (c.teams ?? []).flatMap(({ id, name }) =>
    id == null ? [] : [{ value: String(id), label: name || `战队 ${id}` }]
  )
  const stats = [
    team.members && `${team.members.length} 名正式成员`,
    matchCount != null && `累计参赛 ${matchCount} 场`,
    solvedCount != null && `团队解出 ${solvedCount} 题`,
  ].filter(Boolean)

  return (
    <div className={styles.masthead}>
      <PageHeader
        title={team.name || `战队 ${team.id}`}
        border={false}
        placement="module"
        titleAccessory={
          choices.length > 1 && (
            <PopoverSelect
              label="切换战队"
              triggerLabel="切换战队"
              options={choices}
              value={String(team.id)}
              onChange={(id) => c.selectTeam(Number(id))}
            />
          )
        }
        actions={
          <>
            {c.isCaptain && (
              <>
                <ActionButton
                  icon={<UserPlus size={15} />}
                  shape="pill"
                  size="sm"
                  tone="primary"
                  onClick={() => c.setTab('invite')}
                >
                  邀请队员
                </ActionButton>
                <ActionButton
                  icon={<ClipboardCheck size={15} />}
                  shape="pill"
                  size="sm"
                  onClick={() => c.setTab('requests')}
                >
                  入队申请{c.pendingRequestCount != null && ` (${c.pendingRequestCount})`}
                </ActionButton>
                <ActionButton
                  icon={<Settings2 size={15} />}
                  shape="pill"
                  size="sm"
                  onClick={() => c.setTab('settings')}
                >
                  战队设置
                </ActionButton>
              </>
            )}
            <ActionMenu
              label="创建 / 加入新队"
              triggerContent={
                <>
                  <Plus size={15} />
                  创建 / 加入新队
                </>
              }
              items={[
                { label: '创建战队', icon: <Plus size={15} />, onSelect: () => c.setEntryAction('create') },
                { label: '搜索公开战队', icon: <Search size={15} />, onSelect: () => c.setEntryAction('search') },
                { label: '邀请码加入', icon: <Ticket size={15} />, onSelect: () => c.setEntryAction('code') },
              ]}
            />
            {c.isMember && !c.isCaptain && (
              <ActionMenu
                label="成员操作"
                items={[
                  {
                    label: '退出战队',
                    danger: true,
                    icon: <LogOut size={15} />,
                    onSelect: () => c.setConfirmation({ kind: 'leave' }),
                  },
                ]}
              />
            )}
          </>
        }
      />
      <div className={styles.signature}>
        <TeamAvatar large team={team} />
        <div className={styles.statement}>
          {team.bio?.trim() ? (
            <blockquote className={styles.manifesto}>{team.bio}</blockquote>
          ) : (
            c.isCaptain && (
              <button className={styles.write} onClick={() => c.setTab('settings')} type="button">
                写下战队宣言 →
              </button>
            )
          )}
          <p className={styles.caption}>
            {stats.join(' · ')}
            {team.locked && (
              <span className={styles.lock}>
                <LockKeyhole size={13} aria-hidden />
                已锁定
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
