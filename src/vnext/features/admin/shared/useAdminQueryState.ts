import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'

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

export function useAdminQueryState(defaultPageSize = 20) {
  const [params, setParams] = useSearchParams()
  // 路由提交前的连续输入要叠加，后退或前进后以地址栏为准。
  const latest = useRef(params)
  useLayoutEffect(() => { latest.current = params }, [params])
  const page = positiveInteger(params.get('page'), 1)
  const pageSize = positiveInteger(params.get('pageSize'), defaultPageSize)

  const update = useCallback(
    (
      patch: Record<string, string | number | null | undefined>,
      options: { replace?: boolean; resetPage?: boolean } = {}
    ) => {
      latest.current = patchQuery(latest.current, patch, options.resetPage ?? true)
      setParams(latest.current, { replace: options.replace })
    },
    [setParams]
  )

  const setPage = useCallback(
    (nextPage: number) => {
      update({ page: nextPage <= 1 ? null : nextPage }, { resetPage: false })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [update]
  )

  const getSearch = useCallback(() => {
    const query = latest.current.toString()
    return query ? '?' + query : ''
  }, [])

  return { params, page, pageSize, update, setPage, getSearch }
}

/** 仅在本地筛选结果到齐后修正越界页码，避免初次加载覆盖深链接。 */
export function useAdminLocalPage<T>(
  items: T[] | undefined,
  { page: requested, update }: ReturnType<typeof useAdminQueryState>,
  size: number
) {
  const pageCount = Math.max(1, Math.ceil((items?.length ?? 0) / size))
  const page = Math.min(requested, pageCount)
  const ready = items !== undefined
  useEffect(() => {
    if (ready && requested !== page) update({ page: page === 1 ? null : page }, { replace: true })
  }, [ready, requested, page, update])
  return { pageCount, page, rows: items?.slice((page - 1) * size, page * size) ?? [] }
}
