import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLocation } from 'react-router'
import type { MarkdownOutlineItem } from './MarkdownContent'

/** 目录跟随正文滚动。主动跳转时锁定所选小节，直到读者再次操控滚动。 */
export function useReadingSections(
  container: RefObject<HTMLElement | null>,
  sections: MarkdownOutlineItem[],
  documentId: string | number,
  ready: boolean
) {
  const { hash, key } = useLocation()
  const [active, setActive] = useState('')
  const selectedAnchor = useRef<string | null>(null)

  useEffect(() => {
    const body = container.current
    if (!body || !ready) return
    selectedAnchor.current = null
    const headings = Array.from(body.querySelectorAll<HTMLElement>('article h2[id], article h3[id]'))
    if (!headings.length) return
    const margin = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) || 0
    const readingLine = Math.round(margin + 24)
    const sync = () => {
      if (selectedAnchor.current) return
      let current = headings[0]
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > readingLine + 1) break
        current = heading
      }
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        current = headings[headings.length - 1]
      }
      setActive(current.id)
    }
    sync()
    // Heading crossings determine the current section; scrollend also covers a short final section.
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(sync, {
            rootMargin: `-${readingLine}px 0px 0px 0px`,
            threshold: [0, 1],
          })
    headings.forEach((heading) => observer?.observe(heading))
    const release = () => {
      selectedAnchor.current = null
    }
    const keyScroll = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) release()
    }
    window.addEventListener('wheel', release, { passive: true })
    window.addEventListener('touchstart', release, { passive: true })
    window.addEventListener('pointerdown', release)
    window.addEventListener('keydown', keyScroll)
    window.addEventListener('scrollend', sync)
    return () => {
      observer?.disconnect()
      window.removeEventListener('wheel', release)
      window.removeEventListener('touchstart', release)
      window.removeEventListener('pointerdown', release)
      window.removeEventListener('keydown', keyScroll)
      window.removeEventListener('scrollend', sync)
    }
  }, [container, documentId, sections, ready])

  useEffect(() => {
    selectedAnchor.current = null
    if (!ready || !hash) return
    let id: string
    try {
      id = decodeURIComponent(hash.slice(1))
    } catch {
      return
    }
    const target = document.getElementById(id)
    if (!target || !container.current?.contains(target)) return
    if (sections.some((section) => section.id === id)) {
      selectedAnchor.current = id
      setActive(id)
    }
    const frame = requestAnimationFrame(() => {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [container, key, hash, sections, documentId, ready])

  return sections.some((section) => section.id === active) ? active : sections[0]?.id
}
