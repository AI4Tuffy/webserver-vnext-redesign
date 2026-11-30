import { Search } from 'lucide-react'
import type { RefObject } from 'react'
import { ActionButton, InlineFeedback, SectionHeader, SurfaceCard } from '../../shared'
import { TeamAvatar } from './TeamAvatar'
import styles from './TeamRail.module.css'
import type { useTeamWorkspaceController } from './useTeamWorkspaceController'

export function TeamRail({
  controller,
  selectTeam,
  rail,
}: {
  controller: ReturnType<typeof useTeamWorkspaceController>
  selectTeam: (id: number) => void
  rail: RefObject<HTMLDivElement | null>
}) {
  const { teams, selectedId, mobileDetailOpen } = controller
  return (
    <div className={styles.rail} data-mobile-hidden={mobileDetailOpen} ref={rail}>
      <SurfaceCard padding="sm">
        <SectionHeader
          title={
            <span className={styles.railTitle}>
              我的战队
              {teams && <span className={styles.count}>{teams.length} 支</span>}
            </span>
          }
        />
        {teams?.length ? (
          <nav aria-label="选择战队" className={styles.teamList}>
            {teams.map(
              (team) =>
                team.id != null && (
                  <button
                    aria-pressed={team.id === selectedId}
                    className={styles.teamChoice}
                    data-team-id={team.id}
                    key={team.id}
                    onClick={() => selectTeam(team.id!)}
                    type="button"
                  >
                    <TeamAvatar team={team} />
                    <span className={styles.choiceCopy}>
                      <strong className={styles.choiceName}>{team.name || `战队 ${team.id}`}</strong>
                      <span className={styles.choiceCount}>{team.members?.length ?? 0} 名成员</span>
                    </span>
                  </button>
                )
            )}
          </nav>
        ) : controller.teamsError ? (
          <>
            <InlineFeedback tone="danger">战队列表加载失败。</InlineFeedback>
            <ActionButton onClick={() => controller.mutateTeams()} tone="ghost">
              重试
            </ActionButton>
          </>
        ) : (
          <p className={styles.railMessage} role="status">
            {teams ? '尚未加入战队。' : '正在读取战队…'}
          </p>
        )}
      </SurfaceCard>
      <ActionButton
        className={styles.search}
        icon={<Search size={16} />}
        onClick={() => controller.setEntryAction('search')}
        shape="pill"
      >
        搜索公开战队
      </ActionButton>
    </div>
  )
}
