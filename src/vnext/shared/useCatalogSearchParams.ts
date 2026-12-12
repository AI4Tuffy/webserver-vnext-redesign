import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigationType, useSearchParams, type NavigateOptions } from 'react-router'

/** 路由提交前的连续筛选要叠加；历史前进、后退和外部导航以目标地址为准。 */
export function useCatalogSearchParams() {
  const [params, setParams] = useSearchParams()
  const { key } = useLocation()
  const navigation = useNavigationType()
  const pending = useRef<string[]>([])
  // 输入框同步回显，查询和页码仍在路由提交后一起更新。
  const [searchText, setSearchText] = useState(() => params.get('q') ?? '')

  useLayoutEffect(() => {
    const committed = pending.current.lastIndexOf(params.toString())
    if (navigation === 'POP' || committed < 0) pending.current.length = 0
    else pending.current.splice(0, committed + 1)
    if (!pending.current.length) setSearchText(params.get('q') ?? '')
  }, [key, navigation, params])

  const updateParams = useCallback((edit: (draft: URLSearchParams) => void | URLSearchParams, options?: NavigateOptions) => {
    const current = pending.current.at(-1) ?? params.toString()
    const draft = new URLSearchParams(current)
    const next = edit(draft) ?? draft
    const search = next.toString()
    if (search === current) return
    pending.current.push(search)
    setSearchText(next.get('q') ?? '')
    setParams(next, options)
  }, [params, setParams])

  return { params, updateParams, searchText }
}
