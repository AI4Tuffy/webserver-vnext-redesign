import { useEffect, type RefObject } from 'react'
import type { CraftedSpotKind } from './CraftedSpot'
import { animateCraftedScene } from './craftedMotion'

const mounted = new Set<SVGSVGElement>()

// A wide banner and a filtered empty state can share a page. Reserve motion for the first
// visible sketch; at mobile widths the banner artwork may be hidden and relinquishes its place.
function focalSketch(svg: SVGSVGElement) {
  for (const candidate of mounted) {
    if (candidate.ownerDocument === svg.ownerDocument && candidate.getBoundingClientRect().width > 0) {
      return candidate === svg
    }
  }
  return false
}

export function useCraftedPlayback(ref: RefObject<SVGSVGElement | null>, kind: CraftedSpotKind) {
  useEffect(() => {
    const svg = ref.current
    const host = svg?.closest<HTMLElement>('[data-crafted-host]')
    if (!svg || !host || typeof svg.animate !== 'function') return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let playing: Animation[] = []
    mounted.add(svg)

    function stop() {
      for (const animation of playing) animation.cancel()
      playing = []
    }
    function start() {
      if (motion.matches || playing.length || !svg || !focalSketch(svg)) return
      const sequence = animateCraftedScene(svg, kind)
      playing = sequence
      void Promise.allSettled(sequence.map((animation) => animation.finished)).then(() => {
        if (playing === sequence) playing = []
      })
    }
    function pointerEnter(event: PointerEvent) {
      if (event.pointerType !== 'touch') start()
    }
    function focusIn(event: FocusEvent) {
      if (!(event.relatedTarget instanceof Node) || !host?.contains(event.relatedTarget)) start()
    }
    function preferenceChanged() {
      if (motion.matches) stop()
    }

    const firstFrame = window.requestAnimationFrame(start)
    host.addEventListener('pointerenter', pointerEnter)
    host.addEventListener('focusin', focusIn)
    motion.addEventListener('change', preferenceChanged)
    return () => {
      mounted.delete(svg)
      window.cancelAnimationFrame(firstFrame)
      host.removeEventListener('pointerenter', pointerEnter)
      host.removeEventListener('focusin', focusIn)
      motion.removeEventListener('change', preferenceChanged)
      stop()
    }
  }, [ref, kind])
}
