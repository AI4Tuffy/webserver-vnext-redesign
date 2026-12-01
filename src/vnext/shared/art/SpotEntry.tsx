import { createContext, useContext, useMemo, type ReactNode } from 'react'

type RegisterSpot = (node: SVGSVGElement | null) => void | (() => void)
const EntryContext = createContext<RegisterSpot | null>(null)

// The first batch can arrive after the route itself (lazy module, SWR). Once drawn,
// this visit is spent, even if a filter or a revalidation replaces the entire grid.
function registerFirstFrame(): RegisterSpot {
  const pending = new Set<SVGSVGElement>()
  let frame: number | undefined
  let spent = false

  function enter() {
    frame = undefined
    spent = true
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      pending.clear()
      return
    }
    let index = 0
    for (const node of pending) {
      const box = node.getBoundingClientRect()
      if (box.bottom <= 0 || box.top >= window.innerHeight || box.right <= 0 || box.left >= window.innerWidth) continue
      node.dataset.spotEnter = String(Math.min(index++, 8))
    }
    pending.clear()
  }

  return (node) => {
    if (!node || spent) return
    const clearEntry = () => {
      delete node.dataset.spotEnter
    }
    node.addEventListener('animationend', clearEntry, { once: true })
    node.addEventListener('animationcancel', clearEntry, { once: true })
    pending.add(node)
    frame ??= requestAnimationFrame(enter)
    return () => {
      pending.delete(node)
      node.removeEventListener('animationend', clearEntry)
      node.removeEventListener('animationcancel', clearEntry)
      clearEntry()
      if (pending.size === 0 && frame !== undefined) {
        cancelAnimationFrame(frame)
        frame = undefined
      }
    }
  }
}

export function SpotEntryProvider({ pathname, children }: { pathname: string; children: ReactNode }) {
  const register = useMemo(registerFirstFrame, [pathname])
  return <EntryContext.Provider value={register}>{children}</EntryContext.Provider>
}

export function useSpotEntry() {
  return useContext(EntryContext)
}
