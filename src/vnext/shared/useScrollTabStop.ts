import { useCallback, useState } from 'react'

/** 只在内容可独立滚动时加入 Tab 顺序。表格和预览的内容可能晚于外框渲染。 */
export function useScrollTabStop(axis: 'horizontal' | 'vertical', enabled = true) {
  const [scrollable, setScrollable] = useState(false)
  const ref = useCallback((region: HTMLElement | null) => {
    if (!region || !enabled) return
    const measure = () => {
      setScrollable(axis === 'horizontal'
        ? region.scrollWidth > region.clientWidth
        : region.scrollHeight > region.clientHeight)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(region)
    for (const child of region.children) observer.observe(child)
    return () => observer.disconnect()
  }, [axis, enabled])
  return { ref, tabIndex: enabled && scrollable ? 0 : undefined }
}
