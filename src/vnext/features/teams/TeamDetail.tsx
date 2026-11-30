import type { RefObject } from 'react'
import type { TeamInfoModel } from '@Api'
import { SegmentedControl, segmentedItemClassName } from '../../shared'
import { TeamDetailHeader } from './TeamDetailHeader'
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
      <TeamDetailHeader
        team={team}
        isCaptain={c.isCaptain}
        isMember={c.isMember}
        onLeave={() => c.setConfirmation({ kind: 'leave' })}
        titleRef={titleRef}
      />
      <SegmentedControl activeKey={c.activeTab} className={styles.tabs} aria-label="战队详情" as="nav" size="sm">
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
