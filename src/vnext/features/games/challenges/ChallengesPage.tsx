import { Check, ListTree } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useConfig } from '@Hooks/useConfig'
import { AnswerResult, type ChallengeDetailModel, type ChallengeInfo, SubmissionType } from '@Api'
import { ActionButton, DataState, PageShell, VNextDrawer } from '../../../shared'
import { FlagSubmission } from '../../challenge-runtime/FlagSubmission'
import { InstanceControl } from '../../challenge-runtime/InstanceControl'
import { useGameChallenge, useGameChallengeCatalog } from '../gamePlayerApi'
import { useGameWorkspace } from '../workspace/GameWorkspaceShell'
import { ChallengeCatalog, type ChallengeGroup } from './ChallengeCatalog'
import { ChallengeDesk } from './ChallengeDesk'
import deskStyles from './ChallengeDesk.module.css'
import styles from './ChallengesPage.module.css'
import { useFlagSubmission } from './useFlagSubmission'
import { useGameInstance } from './useGameInstance'

function disabledReason({
  start,
  end,
  practiceMode,
  deadline,
  limit,
  attempts,
}: {
  start?: number
  end?: number
  practiceMode?: boolean
  deadline?: number | null
  limit?: number
  attempts?: number
}) {
  const now = Date.now()
  if (start && now < start) return '比赛尚未开始，当前不能提交。'
  if (end && now >= end && !practiceMode) return '比赛已经结束，当前未开放赛后练习。'
  if (deadline && now >= deadline && !(end && now >= end && practiceMode)) return '该题目的提交期限已结束。'
  if (limit && (attempts ?? 0) >= limit) return '该题目的提交次数已经用完。'
  return null
}

export function ChallengesPage() {
  const { gameId, game, notices, revision } = useGameWorkspace()
  const { config } = useConfig()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = Number(searchParams.get('challenge')) || null
  const query = searchParams.get('q') ?? ''
  const hideSolved = searchParams.get('status') === 'unsolved'
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [flagValues, setFlagValues] = useState<Map<number, string>>(() => new Map())
  const [chosenFlag, setChosenFlag] = useState<{ challenge: number; flag: number } | null>(null)

  const ongoing = Date.now() >= (game.start ?? 0) && Date.now() < (game.end ?? 0)
  const {
    data: teamInfo,
    error: teamError,
    mutate: mutateTeamInfo,
  } = useGameChallengeCatalog(gameId, ongoing ? 10_000 : 0)

  useEffect(() => {
    if (revision > 0) void mutateTeamInfo()
  }, [mutateTeamInfo, revision])

  const groups = useMemo<ChallengeGroup[]>(
    () =>
      Object.entries(teamInfo?.challenges ?? {}).map(([category, challenges]) => ({
        category,
        challenges,
      })),
    [teamInfo?.challenges]
  )
  const allChallenges = useMemo(() => groups.flatMap((group) => group.challenges), [groups])
  const selectedSummary = useMemo(
    () => allChallenges.find((challenge) => challenge.id === selectedId),
    [allChallenges, selectedId]
  )
  const solvedByChallenge = useMemo(() => {
    const result = new Map<number, Set<number>>()
    for (const entry of teamInfo?.rank?.solvedChallenges ?? []) {
      if (entry.type === SubmissionType.Unaccepted) continue
      const flags = result.get(entry.id) ?? new Set<number>()
      flags.add(entry.flagId)
      result.set(entry.id, flags)
    }
    return result
  }, [teamInfo?.rank?.solvedChallenges])

  useEffect(() => {
    if (!allChallenges.length) return
    if (selectedId && allChallenges.some((challenge) => challenge.id === selectedId)) return
    const next = new URLSearchParams(searchParams)
    next.set('challenge', String(allChallenges[0].id))
    setSearchParams(next, { replace: true })
  }, [allChallenges, searchParams, selectedId, setSearchParams])

  const {
    data: challenge,
    error: challengeError,
    mutate: mutateChallenge,
  } = useGameChallenge(gameId, selectedId ?? 0, ongoing ? 60_000 : 0, Boolean(selectedId))

  const displayedChallenge = challenge?.id === selectedId ? challenge : undefined
  const flagIds = (displayedChallenge?.flags ?? []).map((flag, i) => flag.id ?? i + 1)
  const solvedFlagIds = solvedByChallenge.get(selectedId ?? -1) ?? new Set<number>()
  const totalFlags = Math.max(selectedSummary?.totalFlags ?? 0, flagIds.length, 1)
  const solved =
    solvedFlagIds.size >= totalFlags && (flagIds.length <= 1 || flagIds.every((id) => solvedFlagIds.has(id)))
  const completedIds = new Set(
    allChallenges
      .filter((item) =>
        item.id === selectedId
          ? solved
          : (solvedByChallenge.get(item.id)?.size ?? 0) >= Math.max(item.totalFlags ?? 0, 1)
      )
      .map((item) => item.id)
  )
  const remainingFlagIds = flagIds.filter((id) => !solvedFlagIds.has(id))
  const activeFlagId =
    chosenFlag && chosenFlag.challenge === selectedId && remainingFlagIds.includes(chosenFlag.flag)
      ? chosenFlag.flag
      : (remainingFlagIds[0] ?? null)

  const updateChallenge = useCallback(
    (next: ChallengeDetailModel) => {
      void mutateChallenge(next, { revalidate: false })
    },
    [mutateChallenge]
  )
  const refreshChallenge = useCallback(async () => mutateChallenge(), [mutateChallenge])
  const instance = useGameInstance({
    gameId,
    challenge: challenge?.id === selectedId ? challenge : undefined,
    updateChallenge,
    refreshChallenge,
  })
  const flagSubmission = useFlagSubmission(gameId, config.apiPublicKey)

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const selectChallenge = (nextChallenge: ChallengeInfo) => setParam('challenge', String(nextChallenge.id))

  const flagValue = selectedId ? (flagValues.get(selectedId) ?? '') : ''
  const setFlagValue = (value: string) => {
    if (!selectedId) return
    setFlagValues((current) => new Map(current).set(selectedId, value))
  }

  const submitDisabledReason = challenge
    ? disabledReason({
        start: game.start,
        end: game.end,
        practiceMode: game.practiceMode,
        deadline: challenge.deadline,
        limit: challenge.limit,
        attempts: challenge.attempts,
      })
    : null
  const submissionFlagId = flagIds.length > 1 ? activeFlagId : null
  const pending = selectedId ? flagSubmission.isPending(selectedId, submissionFlagId, flagValue) : false

  const submitFlag = async () => {
    if (!challenge?.id || !flagValue.trim() || solved || submitDisabledReason || pending) return
    const capturedId = challenge.id
    const capturedValue = flagValue
    const result = await flagSubmission.submit({
      challengeId: capturedId,
      challengeTitle: challenge.title || selectedSummary?.title || `题目 ${capturedId}`,
      flagId: submissionFlagId,
      value: capturedValue,
    })
    if (result === AnswerResult.Accepted) {
      setFlagValues((current) => {
        if (current.get(capturedId) !== capturedValue) return current
        const next = new Map(current)
        next.set(capturedId, '')
        return next
      })
      await Promise.all([mutateTeamInfo(), mutateChallenge()])
    }
  }

  if (!teamInfo && !teamError) {
    return (
      <PageShell>
        <DataState loading title="题目工作区加载中" />
      </PageShell>
    )
  }
  if (teamError || !teamInfo) {
    return (
      <PageShell>
        <DataState description="当前账户尚未通过报名审核，或题目服务暂时不可用。" title="无法进入题目工作区" />
      </PageShell>
    )
  }
  if (!allChallenges.length) {
    return (
      <PageShell>
        <DataState description="比赛尚未发布题目，请等待管理员开放。" title="暂无题目" />
      </PageShell>
    )
  }

  const catalog = (onSelect: (item: ChallengeInfo) => void) => (
    <ChallengeCatalog
      groups={groups}
      hideSolved={hideSolved}
      onHideSolvedChange={(value) => setParam('status', value ? 'unsolved' : null)}
      onQueryChange={(value) => setParam('q', value || null)}
      onSelect={onSelect}
      query={query}
      selectedId={selectedId}
      completedIds={completedIds}
    />
  )

  return (
    <PageShell gap="none">
      <div className={styles.mobileToolbar}>
        <ActionButton
          aria-haspopup="dialog"
          size="sm"
          shape="pill"
          icon={<ListTree size={17} />}
          onClick={() => setCatalogOpen(true)}
          type="button"
        >
          题目列表
        </ActionButton>
      </div>
      <VNextDrawer onClose={() => setCatalogOpen(false)} open={catalogOpen} side="left" size="narrow" title="题目列表">
        {(close) => catalogOpen && catalog((item) => close(() => selectChallenge(item)))}
      </VNextDrawer>
      <div className={styles.workspaceLayout}>
        <aside aria-label="题目目录" className={styles.catalogRail}>
          {catalog(selectChallenge)}
        </aside>
        {!displayedChallenge && !challengeError ? (
          <DataState loading title="题目加载中" />
        ) : challengeError || !displayedChallenge ? (
          <DataState description="题目不存在、尚未开放或当前队伍没有访问权限。" title="题目加载失败" />
        ) : (
          <ChallengeDesk
            challenge={displayedChallenge}
            summary={selectedSummary}
            notices={notices}
            submissions={flagSubmission.submissions}
          >
            <InstanceControl controller={instance} presentation="workbench" />
            {solved ? (
              <p className={deskStyles.completed} role="status">
                <Check aria-hidden size={16} />
                本题已解出 · 已计入团队总分
              </p>
            ) : (
              <FlagSubmission
                presentation="workbench"
                activeFlagId={activeFlagId}
                challenge={displayedChallenge}
                disabledReason={submitDisabledReason}
                feedback={flagSubmission.feedbackFor(displayedChallenge.id ?? 0)}
                onFlagChange={(flag) => selectedId && setChosenFlag({ challenge: selectedId, flag })}
                onSubmit={() => void submitFlag()}
                onValueChange={setFlagValue}
                pending={pending}
                solved={false}
                solvedFlagIds={solvedFlagIds}
                value={flagValue}
              />
            )}
          </ChallengeDesk>
        )}
      </div>
    </PageShell>
  )
}
