import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SpotEntryProvider } from './SpotEntry'
import { LINE_SPOT_ICONS, type LineSpotName } from './lineSpotIcons'
import { LineSpot, LineSpotTile, linePosterIcon } from './spot'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('LineSpot', () => {
  it('每枚线描有一个活动部件、稳定主体和一处墨面或排线', () => {
    for (const icon of Object.keys(LINE_SPOT_ICONS) as LineSpotName[]) {
      const { container, unmount } = render(<LineSpot icon={icon} />)
      const svg = container.querySelector('svg')!
      expect(svg).toHaveAttribute('viewBox', '0 0 64 64')
      expect(svg.querySelectorAll('[data-part="actor"]')).toHaveLength(1)
      expect(svg.querySelector('[data-part="actor"]')!.parentElement!.childElementCount).toBeGreaterThan(1)
      expect(svg.querySelectorAll('[class*="lineTone"], [class*="lineHatch"]')).toHaveLength(1)
      expect(svg.querySelector('filter')).toBeNull()
      unmount()
    }
    expect(new Set(Array.from({ length: 5 }, (_, i) => linePosterIcon('game', i))).size).toBe(5)
    expect(new Set(Array.from({ length: 4 }, (_, i) => linePosterIcon('course', i))).size).toBe(4)
  })

  it('仅本次路由首次可见的一批入场，同页替换卡片保持静止，离开再回来重新入场', () => {
    vi.useFakeTimers()
    vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 20, 64, 64))
    const gallery = (pathname: string, icons: LineSpotName[]) => (
      <SpotEntryProvider pathname={pathname}>
        {icons.map((icon) => (
          <LineSpotTile key={icon} icon={icon} palette="sand" />
        ))}
      </SpotEntryProvider>
    )
    const { container, rerender } = render(gallery('/practice', []))
    const steps = () =>
      Array.from(container.querySelectorAll('[data-spot-enter]'), (node) => node.getAttribute('data-spot-enter'))
    const frame = () => act(() => vi.advanceTimersByTime(20))
    rerender(gallery('/practice', ['pwn', 'web']))
    frame()
    expect(steps()).toEqual(['0', '1'])
    container.querySelectorAll('svg').forEach((node) => fireEvent.animationEnd(node))
    expect(steps()).toEqual([])
    rerender(gallery('/practice', ['web', 'crypto']))
    frame()
    expect(steps()).toEqual([])
    rerender(gallery('/games', ['trophy']))
    frame()
    expect(steps()).toEqual(['0'])
    rerender(gallery('/practice', ['crypto']))
    frame()
    expect(steps()).toEqual(['0'])
  })
})
