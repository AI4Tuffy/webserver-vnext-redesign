import { ArrowLeft, Plus, UserPlus } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import {
  ActionButton,
  ActionLink,
  DataState,
  EditorialPlate,
  InlineFeedback,
  PageHeader,
  PageShell,
  SplitWorkspace,
} from '../../shared'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { TeamConfirmationDialog } from './TeamConfirmationDialog'
import { TeamDetail } from './TeamDetail'
import { TeamDialogs } from './TeamDialogs'
import { TeamOperationsArt } from './TeamOperationsArt'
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

  return (
    <PageShell className={styles.page}>
      <div className={styles.masthead}>
        <PageHeader
          title="战队协作"
          border={false}
          illustration={
            <EditorialPlate aspect="20/13" className={styles.plate} slot="module-teams">
              <TeamOperationsArt />
            </EditorialPlate>
          }
        />
        {account.isAuthenticated && (
          <div className={styles.actions}>
            <ActionButton
              icon={<Plus size={16} />}
              onClick={() => controller.setCreateOpen(true)}
              shape="pill"
              tone="primary"
            >
              创建战队
            </ActionButton>
            <ActionButton icon={<UserPlus size={16} />} onClick={() => controller.openJoin('code')} shape="pill">
              邀请码加入
            </ActionButton>
          </div>
        )}
      </div>

      {!account.isAuthenticated ? (
        account.isLoading ? (
          <DataState loading title="账户检查中" />
        ) : (
          <div className={styles.state}>
            <DataState title="登录后管理战队" description="创建战队、加入已有战队，或查看成员与入队申请。" />
            <ActionLink to="/account/login?returnUrl=%2Fteams" shape="pill" tone="primary">
              登录
            </ActionLink>
          </div>
        )
      ) : (
        <>
          {controller.feedback && !controller.confirmation && (
            <InlineFeedback tone={controller.feedback.tone}>{controller.feedback.message}</InlineFeedback>
          )}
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
              ) : selectedId ? (
                <div className={styles.state}>
                  <DataState
                    loading={!controller.detailError}
                    error={controller.detailError}
                    title={controller.detailError ? '战队详情加载失败' : '正在读取战队'}
                  />
                  {controller.detailError && (
                    <ActionButton onClick={() => controller.retryDetails()}>重试</ActionButton>
                  )}
                </div>
              ) : (
                <DataState
                  title={teams ? '选择战队' : '正在读取战队'}
                  loading={!teams && !controller.teamsError}
                  description="可以创建战队、使用邀请码，或搜索公开战队提交申请。"
                />
              )}
            </div>
          </SplitWorkspace>
          <TeamDialogs
            createOpen={controller.createOpen}
            joinOpen={controller.joinOpen}
            joinMode={controller.joinMode}
            onCreateClose={() => controller.setCreateOpen(false)}
            onFeedback={controller.setFeedback}
            onJoinClose={controller.closeJoin}
            onJoinModeChange={controller.setJoinMode}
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
