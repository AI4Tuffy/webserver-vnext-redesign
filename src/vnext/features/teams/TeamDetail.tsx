import { LogOut } from 'lucide-react'
import type { RefObject } from 'react'
import type { TeamInfoModel } from '@Api'
import { ActionMenu, SegmentedControl, segmentedItemClassName, SpecItem, SpecStrip } from '../../shared'
import { TeamAvatar } from './TeamAvatar'
import { TeamMembersPanel } from './TeamMembersPanel'
import { TeamOverviewPanel } from './TeamOverviewPanel'
import { TeamRequestsPanel } from './TeamRequestsPanel'
import { TeamSettingsPanel } from './TeamSettingsPanel'
import styles from './TeamsPage.module.css'
import type { useTeamWorkspaceController } from './useTeamWorkspaceController'

const tabs = [
  { id: 'overview', label: '概览' },
  { id: 'members', label: '成员' },
  { id: 'requests', label: '加入申请' },
  { id: 'settings', label: '设置' },
] as const

export function TeamDetail({
  team,
  controller: c,
  titleRef,
}: {
  team: TeamInfoModel
  controller: ReturnType<typeof useTeamWorkspaceController>
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  return (
    <section aria-label="战队工作区" className={styles.station}>
      <header className={styles.identity}>
        <TeamAvatar large team={team} />
        <div className={styles.identityCopy}>
          <h2 className={styles.teamName} tabIndex={-1} ref={titleRef}>
            {team.name || `战队 ${team.id}`}
          </h2>
          {team.bio && <p className={styles.bio}>{team.bio}</p>}
        </div>
        {c.isMember && !c.isCaptain && (
          <ActionMenu
            label="战队操作"
            items={[
              {
                label: '退出战队',
                icon: <LogOut size={16} />,
                danger: true,
                onSelect: () => c.setConfirmation({ kind: 'leave' }),
              },
            ]}
          />
        )}
      </header>
      <SpecStrip className={styles.specs}>
        <SpecItem label="成员人数" value={team.members?.length ?? 0} />
        <SpecItem label="战队状态" value={team.locked ? '已锁定' : '可用'} />
        <SpecItem label="我的角色" value={c.isCaptain ? '队长' : c.isMember ? '成员' : '访客'} />
      </SpecStrip>
      <SegmentedControl activeKey={c.activeTab} aria-label="战队详情" as="nav" size="sm">
        {tabs
          .filter((tab) => c.isCaptain || tab.id === 'overview' || tab.id === 'members')
          .map(({ id, label }) => (
            <button
              key={id}
              aria-pressed={c.activeTab === id}
              className={segmentedItemClassName}
              onClick={() => c.setTab(id)}
              type="button"
            >
              {label}
              {id === 'requests' && Boolean(c.pendingRequestCount) && ` (${c.pendingRequestCount})`}
            </button>
          ))}
      </SegmentedControl>
      {c.activeTab === 'overview' && (
        <TeamOverviewPanel
          team={team}
          inviteCode={c.inviteCode}
          inviteError={c.inviteError}
          isCaptain={c.isCaptain}
          submitting={c.submitting}
          onRetryInvite={c.retryInvite}
          onRefreshInviteCode={c.refreshInviteCode}
          onShowMembers={() => c.setTab('members')}
        />
      )}
      {c.activeTab === 'members' && (
        <TeamMembersPanel team={team} isCaptain={c.isCaptain} onConfirm={c.setConfirmation} />
      )}
      {c.activeTab === 'requests' && c.isCaptain && (
        <TeamRequestsPanel
          requests={c.requests}
          error={c.requestsError}
          onReview={c.reviewRequest}
          onRetry={c.retryRequests}
          submitting={c.submitting}
        />
      )}
      {c.activeTab === 'settings' && c.isCaptain && (
        <TeamSettingsPanel
          editName={c.editName}
          editBio={c.editBio}
          avatarFile={c.avatarFile}
          onEditName={c.setEditName}
          onEditBio={c.setEditBio}
          onAvatarFile={c.setAvatarFile}
          onConfirm={c.setConfirmation}
          onSave={c.saveTeam}
          onUploadAvatar={c.uploadAvatar}
          submitting={c.submitting}
        />
      )}
    </section>
  )
}
