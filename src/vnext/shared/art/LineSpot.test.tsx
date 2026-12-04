import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LINE_SPOT_ICONS, type LineSpotName } from './lineSpotIcons'
import { LineSpot, LineSpotTile, linePosterIcon } from './spot'

describe('LineSpot', () => {
  it('renders each printed mark as static decorative ink with one area of shading or hatching', () => {
    for (const icon of Object.keys(LINE_SPOT_ICONS) as LineSpotName[]) {
      const { container, unmount } = render(<LineSpot icon={icon} />)
      const svg = container.querySelector('svg')!
      expect(svg).toHaveAttribute('viewBox', '0 0 64 64')
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg).toHaveAttribute('focusable', 'false')
      expect(svg.querySelectorAll('[class*="lineTone"], [class*="lineHatch"]')).toHaveLength(1)
      expect(svg.querySelector('filter, animate, animateTransform, [data-motion]')).toBeNull()
      unmount()
    }
  })

  it('keeps the same game and course marks when the surrounding gallery is filtered', () => {
    expect(new Set(Array.from({ length: 5 }, (_, i) => linePosterIcon('game', i))).size).toBe(5)
    expect(new Set(Array.from({ length: 4 }, (_, i) => linePosterIcon('course', i))).size).toBe(4)
    const tile = (seed: number) => <LineSpotTile key={seed} icon={linePosterIcon('game', seed)} palette="sand" />
    const { container, rerender } = render(<>{[1, 2, 3].map(tile)}</>)
    const retained = container.querySelector('[data-line-spot="stopwatch"]')
    rerender(<>{[2, 4].map(tile)}</>)
    expect(container.querySelector('[data-line-spot="stopwatch"]')).toBe(retained)
  })
})
