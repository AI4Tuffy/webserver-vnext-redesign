import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type GameCatalogItem, useGameCatalog } from './gameCatalog'

const cache = vi.hoisted(() => ({ data: [] as GameCatalogItem[], mutate: vi.fn() }))

vi.mock('swr', () => ({ default: () => cache }))

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('赛事目录时间边界', () => {
  it('跨过开赛、结束时间自动变更状态和排序，不改写缓存也不另外请求', () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    cache.data = [
      { id: 1, start: 100, end: 11_000, startsAt: 100, endsAt: 11_000, status: 'ongoing' },
      { id: 2, start: 12_000, end: 13_000, startsAt: 12_000, endsAt: 13_000, status: 'upcoming' },
    ]
    const { result, unmount } = renderHook(() => useGameCatalog())
    expect(result.current.games).toBe(cache.data)
    act(() => vi.advanceTimersByTime(1_000))
    expect(result.current.games?.map((item) => item.id)).toEqual([2, 1])
    expect(result.current.games?.map((item) => item.status)).toEqual(['upcoming', 'ended'])
    act(() => vi.advanceTimersByTime(1_000))
    expect(result.current.games?.[0].status).toBe('ongoing')
    act(() => vi.advanceTimersByTime(1_000))
    expect(result.current.games?.map((item) => item.status)).toEqual(['ended', 'ended'])
    expect(cache.data.map((item) => item.status)).toEqual(['ongoing', 'upcoming'])
    expect(cache.mutate).not.toHaveBeenCalled()
    unmount()
  })
})
