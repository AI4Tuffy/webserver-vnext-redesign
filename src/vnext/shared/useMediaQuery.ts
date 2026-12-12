import { useMemo, useSyncExternalStore } from 'react'

/** 仅在断点改变交互结构时订阅，纯布局切换由 CSS 处理。 */
export function useMediaQuery(query: string) {
  const store = useMemo(() => {
    const media = window.matchMedia(query)
    return {
      read: () => media.matches,
      subscribe: (notify: () => void) => {
        media.addEventListener('change', notify)
        return () => media.removeEventListener('change', notify)
      },
    }
  }, [query])
  return useSyncExternalStore(store.subscribe, store.read)
}
