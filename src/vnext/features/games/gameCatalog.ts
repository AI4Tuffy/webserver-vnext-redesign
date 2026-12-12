import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import api, { BasicGameInfoModel } from '@Api'

export type GameListStatus = 'ongoing' | 'upcoming' | 'ended'

export interface GameCatalogItem extends BasicGameInfoModel {
  status: GameListStatus
  startsAt: number
  endsAt: number
}

const PAGE_SIZE = 50

export function gameListStatus(game: Pick<BasicGameInfoModel, 'start' | 'end'>, now = Date.now()): GameListStatus {
  if (now < game.start) return 'upcoming'
  if (now >= game.end) return 'ended'
  return 'ongoing'
}

function sortGames(left: GameCatalogItem, right: GameCatalogItem) {
  const rank: Record<GameListStatus, number> = { ongoing: 0, upcoming: 1, ended: 2 }
  const statusDifference = rank[left.status] - rank[right.status]
  if (statusDifference !== 0) return statusDifference
  if (left.status === 'ended') return right.endsAt - left.endsAt
  return left.startsAt - right.startsAt
}

export async function fetchGameCatalog(signal?: AbortSignal) {
  const games = new Map<number, BasicGameInfoModel>()
  let skip = 0
  for (;;) {
    const { data: page } = await api.game.gameGames({ count: PAGE_SIZE, skip }, { signal })
    const before = games.size
    for (const game of page.data) games.set(game.id, game)
    skip += page.data.length
    if (page.total != null ? skip >= page.total : page.data.length < PAGE_SIZE) break
    if (games.size === before) throw new Error('赛事目录分页未完整返回')
  }

  return [...games.values()]
    .map<GameCatalogItem>((game) => ({
      ...game,
      startsAt: game.start,
      endsAt: game.end,
      status: gameListStatus(game),
    }))
    .sort(sortGames)
}

/** 不等下一轮网络刷新。按已有的赛程在开赛、结束时更新状态和次序。 */
function useScheduledCatalog(data?: GameCatalogItem[]) {
  const [revision, setRevision] = useState(0)
  const { games, nextChange } = useMemo(() => {
    const now = Date.now()
    let nextChange = Infinity
    let changed = false
    const entries = data?.map((game) => {
      const status = gameListStatus(game, now)
      if (status === 'upcoming') nextChange = Math.min(nextChange, game.start)
      if (status === 'ongoing') nextChange = Math.min(nextChange, game.end)
      if (status === game.status) return game
      changed = true
      return { ...game, status }
    })
    return { games: changed ? entries?.sort(sortGames) : data, nextChange }
  }, [data, revision])

  useEffect(() => {
    if (!Number.isFinite(nextChange)) return
    const refresh = () => setRevision((current) => current + 1)
    const delay = Math.min(Math.max(0, nextChange - Date.now()), 2_147_483_647)
    const timer = window.setTimeout(refresh, delay)
    return () => window.clearTimeout(timer)
  }, [nextChange, revision])

  return games
}

export function useGameCatalog() {
  const result = useSWR('vnext:game-catalog', () => fetchGameCatalog(), {
    refreshInterval: 5 * 60 * 1000,
    revalidateOnFocus: false,
  })

  const games = useScheduledCatalog(result.data)
  return {
    games,
    error: result.error,
    isLoading: !result.data && !result.error,
    mutate: result.mutate,
  }
}

export function gameStatusLabel(status: GameListStatus) {
  if (status === 'ongoing') return '进行中'
  if (status === 'upcoming') return '即将开始'
  return '已结束'
}

export function gameStatusTone(status: GameListStatus) {
  if (status === 'ongoing') return 'success' as const
  if (status === 'upcoming') return 'info' as const
  return 'neutral' as const
}

export function participationLabel(limit?: number) {
  if (limit === 1) return '个人参赛'
  if (!limit) return '团队参赛'
  return `每队最多 ${limit} 人`
}

const gameTimeOptions: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
}
const gameTime = new Intl.DateTimeFormat('zh-CN', gameTimeOptions)
const gameTimeWithYear = new Intl.DateTimeFormat('zh-CN', { ...gameTimeOptions, year: 'numeric' })

export function formatGameTime(value: number) {
  const formatter = new Date(value).getFullYear() === new Date().getFullYear() ? gameTime : gameTimeWithYear
  return formatter.format(value)
}

export function formatGameRange(game: GameCatalogItem) {
  return `${formatGameTime(game.startsAt)} - ${formatGameTime(game.endsAt)}`
}
