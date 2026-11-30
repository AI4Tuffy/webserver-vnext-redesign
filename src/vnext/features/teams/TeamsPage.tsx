import { ArrowLeft, Plus, UserPlus } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import {
  ActionButton,
  DataState,
  InlineFeedback,
  PageHeader,
  PageShell,
  SplitWorkspace,
  SurfaceCard,
} from '../../shared'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { TeamConfirmationDialog } from './TeamConfirmationDialog'
import { TeamDetail } from './TeamDetail'
import { TeamDialogs } from './TeamDialogs'
import { TeamEntry } from './TeamEntry'
import { TeamRail } from './TeamRail'
import styles from './TeamsPage.module.css'
import { useTeamWorkspaceController } from './useTeamWorkspaceController'

export function TeamsPage() {
  const controller = useTeamWorkspaceController()
  const { account, teams, selectedId, selectedTeam, mobileDetailOpen } = controller
  const title = useRef<HTMLHeadingElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  useVNextPageTitle('战队协作')

  const focusAfterNavigation = useRef<{ destination: 'list' | 'detail'; id: number | null } | null>(null)
  useLayoutEffect(() => {
    const pending = focusAfterNavigation.current
    if (!pending) return
    if (pending.destination === 'detail' && mobileDetailOpen && selectedTeam?.id === pending.id) {
      title.current?.focus()
      focusAfterNavigation.current = null
    } else if (pending.destination === 'list' && !mobileDetailOpen) {
      const previous = rail.current?.querySelector<HTMLButtonElement>(`[data-team-id="${pending.id}"]`)
      const target = previous ?? rail.current?.querySelector<HTMLButtonElement>('button')
      target?.focus()
      focusAfterNavigation.current = null
    }
  }, [mobileDetailOpen, selectedTeam?.id])

  function selectTeam(id: number) {
    if (window.matchMedia('(max-width: 960px)').matches) focusAfterNavigation.current = { destination: 'detail', id }
    controller.selectTeam(id)
  }

  function backToList() {
    focusAfterNavigation.current = { destination: 'list', id: selectedId }
    controller.clearSelection()
  }

  const workspace = account.isAuthenticated && Boolean(teams?.length || selectedId)
  const welcome = account.isAuthenticated
    ? teams?.length === 0 && !selectedId && !controller.teamsError
    : !account.isLoading
  return (
    <PageShell className={styles.page}>
      {welcome ? (
        <TeamEntry onAction={account.isAuthenticated ? controller.setEntryAction : undefined} />
      ) : (
        <PageHeader
          density="compact"
          title="战队协作"
          description="组建参赛队伍、管理成员名册与入队审核。"
          actions={
            workspace && (
              <>
                <ActionButton
                  icon={<Plus size={16} />}
                  onClick={() => controller.setEntryAction('create')}
                  shape="pill"
                  tone="primary"
                >
                  创建战队
                </ActionButton>
                <ActionButton icon={<UserPlus size={16} />} onClick={() => controller.setEntryAction('code')} shape="pill">
                  加入战队
                </ActionButton>
              </>
            )
          }
        />
      )}
      {controller.feedback && !controller.confirmation && (
        <InlineFeedback tone={controller.feedback.tone}>{controller.feedback.message}</InlineFeedback>
      )}
      {workspace ? (
        <SplitWorkspace
          aside={<TeamRail controller={controller} selectTeam={selectTeam} rail={rail} />}
          asidePosition="left"
          asideWidth="narrow"
          className={styles.workspace}
        >
          <div className={styles.detail} data-mobile-hidden={!mobileDetailOpen}>
            <ActionButton className={styles.back} icon={<ArrowLeft size={16} />} onClick={backToList} tone="ghost">
              返回战队列表
            </ActionButton>
            {selectedTeam ? (
              <TeamDetail controller={controller} key={selectedTeam.id} team={selectedTeam} titleRef={title} />
            ) : (
              <SurfaceCard className={styles.state}>
                <DataState
                  loading={!controller.detailError}
                  error={controller.detailError}
                  title={controller.detailError ? '战队详情加载失败' : '正在读取战队'}
                />
                {controller.detailError && <ActionButton onClick={() => controller.retryDetails()}>重试</ActionButton>}
              </SurfaceCard>
            )}
          </div>
        </SplitWorkspace>
      ) : (
        !welcome && (
          <SurfaceCard className={styles.state}>
            <DataState
              loading={!controller.teamsError}
              error={controller.teamsError}
              title={controller.teamsError ? '战队列表加载失败' : account.isLoading ? '账户检查中' : '正在读取战队'}
            />
            {controller.teamsError && <ActionButton onClick={() => controller.mutateTeams()}>重试</ActionButton>}
          </SurfaceCard>
        )
      )}
      {account.isAuthenticated && (
        <>
          <TeamDialogs
            createOpen={controller.entryAction === 'create'}
            joinOpen={controller.entryAction === 'search' || controller.entryAction === 'code'}
            joinMode={controller.entryAction === 'code' ? 'code' : 'search'}
            onCreateClose={() => controller.setEntryAction(null)}
            onFeedback={controller.setFeedback}
            onJoinClose={() => controller.setEntryAction(null)}
            onJoinModeChange={controller.setEntryAction}
            onTeamCreated={(id) => id != null && selectTeam(id)}
            onTeamsChanged={controller.mutateTeams}
            teams={teams}
          />
          <TeamConfirmationDialog
            action={controller.confirmation}
            error={controller.feedback?.tone === 'danger' ? controller.feedback.message : undefined}
            onClose={() => controller.setConfirmation(null)}
            onConfirm={controller.runConfirmedAction}
            teamName={selectedTeam?.name}
          />
        </>
      )}
    </PageShell>
  )
}
