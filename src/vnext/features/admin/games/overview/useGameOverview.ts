import useSWR from 'swr'
import { type GameInfoModel, ParticipationStatus } from '@Api'
import { phaseMeta } from '../../../awdp/awdpDomain'
import { teamLabGameAdminApi, teamLabGameAdminKeys } from '../../api/teamlabGameAdminApi'
import { awdpAdminApi } from '../../awdp/api/awdpAdminApi'
import { useTheoryPaper } from '../../theory/useTheoryAdmin'
import { gameSections } from '../gameSections'
import { gameLifecycle } from '../gamePresentation'
import { phaseLifecycle } from '../phases/phaseModel'
import { rolloutStatusMeta } from '../teamlab/teamLabGamePresentation'
import { useAdminGameChallenges } from '../useAdminGames'
import { useAdminGameNotices, useAdminGameParticipations, useAdminGamePhases } from '../useGameOperations'

function useGameContent(gameId: number, type: GameInfoModel['gameType'], live: boolean) {
  const sections = gameSections(type)
  const enabled = (id: typeof sections[number]['id']) => sections.some(item => item.id === id)
  const ctf = useAdminGameChallenges(enabled('challenges') ? gameId : 0)
  const theory = useTheoryPaper(enabled('theory') ? gameId : 0)
  // 总览只取当前轮次和场景状态，不加载实例明细、镜像、专业日志和题库。
  const awdp = useSWR(enabled('awdp') ? ['vnext:admin:awdp-status', gameId] : null,
    () => awdpAdminApi.status(gameId), { refreshInterval: live ? 30_000 : 0 })
  const lab = useSWR(enabled('pentest') ? teamLabGameAdminKeys.state(gameId) : null,
    () => teamLabGameAdminApi.state(gameId))

  const challenges = ctf.challenges
  const paper = theory.paper
  const round = awdp.data
  const state = lab.data
  const sources = {
    challenges: {
      request: ctf,
      summary: challenges?.length
        ? `已启用 ${challenges.filter(item => item.isEnabled).length} / ${challenges.length} 题`
        : '尚未添加题目',
    },
    theory: {
      request: theory,
      summary: paper ? `${paper.isPublished ? '已发布' : '草稿'} · ${paper.questions?.length ?? 0} 题` : '尚未组卷',
    },
    awdp: {
      request: awdp,
      summary: round && round.currentRound > 0
        ? `第 ${round.currentRound} 轮 · ${phaseMeta(round.status).label}`
        : '轮次尚未开始',
    },
    pentest: {
      request: lab,
      summary: state?.rollout ? rolloutStatusMeta[state.rollout.status].label : state?.binding ? '已绑定场景' : '尚未绑定场景',
    },
  }
  return sections.map(section => ({ ...section, ...sources[section.id] }))
}

export function useGameOverview(game: GameInfoModel, now: number) {
  const id = game.id as number
  const lifecycle = gameLifecycle(game, now)
  const teams = useAdminGameParticipations(id)
  const activeId = lifecycle === 'ended' ? 0 : id
  const notices = useAdminGameNotices(activeId)
  const phases = useAdminGamePhases(activeId)
  const content = useGameContent(id, game.gameType, lifecycle === 'running')
  const pending = teams.error ? undefined : teams.participations?.filter(item => item.status === ParticipationStatus.Pending).length
  const accepted = teams.participations?.filter(item => item.status === ParticipationStatus.Accepted).length
  const latest = notices.notices?.slice().sort((a, b) => b.time - a.time)[0]
  const active = phases.error ? undefined : phases.phases?.find(phase => phaseLifecycle(phase, now) === 'active')

  const refresh = (mutateGame: () => Promise<unknown>) => {
    const requests = [teams, ...(activeId ? [notices, phases] : []), ...content.map(item => item.request)]
    return Promise.allSettled([mutateGame(), ...requests.map(request => request.mutate())])
  }
  return { lifecycle, teams, pending, accepted, notices, latest, phases, active, content, refresh }
}
