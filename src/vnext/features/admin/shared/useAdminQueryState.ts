import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { useCatalogSearchParams } from '../../../shared/useCatalogSearchParams'
import { scrollToAdminPageStart } from './adminScroll'

export function positiveInteger(value: string | null, fallback: number) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

export function numericEnumValue<T extends number>(value: string | null, allowed: readonly T[]) {
  if (value === null || value.trim() === '') return undefined
  const parsed = Number(value)
  return allowed.includes(parsed as T) ? (parsed as T) : undefined
}

export function patchQuery(
  current: URLSearchParams,
  patch: Record<string, string | number | null | undefined>,
  resetPage = true
) {
  const next = new URLSearchParams(current)
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined || value === '') next.delete(key)
    else next.set(key, String(value))
  }
  if (resetPage && !Object.prototype.hasOwnProperty.call(patch, 'page')) next.delete('page')
  return next
}

/** 仅在当前页内筛选时保留页码，否则搜索后回到首个结果。 */
export function useAdminQueryState(defaultPageSize = 20, filterScope: 'all' | 'currentPage' = 'all') {
  const { params, updateParams, searchText } = useCatalogSearchParams()
  const [draft, setQuery] = useState<string>()
  const { key } = useLocation()
  const navigation = useNavigationType()
  const page = positiveInteger(params.get('page'), 1)
  const pageSize = positiveInteger(params.get('pageSize'), defaultPageSize)

  const update = useCallback(
    (
      patch: Record<string, string | number | null | undefined>,
      options: { replace?: boolean; resetPage?: boolean } = {}
    ) => {
      const resetPage = options.resetPage ?? filterScope === 'all'
      updateParams((current) => patchQuery(current, patch, resetPage), { replace: options.replace })
    },
    [filterScope, updateParams]
  )

  // 输入与已提交的 q 分开存放，翻页或切换筛选的路由回写不能覆盖刚输入的字。
  // 浏览器前进、后退以目标历史条目为准，放弃上一个页面尚未提交的搜索。
  useLayoutEffect(() => {
    if (navigation === 'POP') setQuery(undefined)
  }, [key, navigation])

  useEffect(() => {
    if (draft === undefined) return
    const timer = window.setTimeout(() => {
      const next = draft.trim()
      if (next !== searchText) update({ q: next || null }, { replace: true })
      setQuery(undefined)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [draft, searchText, update])

  const setPage = useCallback(
    (nextPage: number) => {
      update({ page: nextPage <= 1 ? null : nextPage }, { resetPage: false })
      scrollToAdminPageStart()
    },
    [update]
  )

  return { params, page, pageSize, update, setPage, query: draft ?? searchText, setQuery }
}
