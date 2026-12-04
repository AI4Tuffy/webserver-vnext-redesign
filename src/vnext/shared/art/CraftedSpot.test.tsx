import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CraftedSpot, type CraftedSpotKind } from './CraftedSpot'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  Reflect.deleteProperty(SVGElement.prototype, 'animate')
})

function browserMotion() {
  vi.useFakeTimers()
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 56, 56))
  const animate = vi.fn((_frames: Keyframe[], { duration }: KeyframeAnimationOptions) => ({
    cancel: vi.fn(),
    finished: new Promise<void>((resolve) => window.setTimeout(resolve, Number(duration))),
  }))
  Object.defineProperty(SVGElement.prototype, 'animate', { configurable: true, value: animate })
  return animate
}

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

describe('CraftedSpot', () => {
  it('renders five completed, non-scaling sketches with a single wash and normalized drawing paths', () => {
    const kinds: CraftedSpotKind[] = ['writing-note', 'paper-plane', 'node-cursor', 'unlock-key', 'scan-sheet']
    for (const kind of kinds) {
      const { container, unmount } = render(<CraftedSpot kind={kind} />)
      const svg = container.querySelector('svg')!
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg.querySelectorAll('[class*="tone"]')).toHaveLength(1)
      for (const shape of svg.querySelectorAll('path, circle')) {
        if (shape.closest('mask')) expect(shape).not.toHaveAttribute('vector-effect')
        else expect(shape).toHaveAttribute('vector-effect', 'non-scaling-stroke')
      }
      for (const path of svg.querySelectorAll('[stroke-dasharray]')) {
        expect(path).toHaveAttribute('pathLength', '1')
      }
      unmount()
    }
  })

  it('plays once, ignores re-entry while busy, and replays forward on fresh pointer or keyboard entry', async () => {
    const animate = browserMotion()
    const { container } = render(
      <div data-crafted-host="">
        <CraftedSpot kind="paper-plane" /><button>加入</button><button>创建</button>
      </div>
    )
    const host = container.firstElementChild!
    const [join, create] = container.querySelectorAll('button')
    await advance(25)
    expect(animate).toHaveBeenCalledTimes(2)
    fireEvent.pointerLeave(host)
    fireEvent.pointerEnter(host)
    fireEvent.focusIn(join)
    expect(animate).toHaveBeenCalledTimes(2)
    await advance(710)
    fireEvent.pointerEnter(host)
    expect(animate).toHaveBeenCalledTimes(4)
    expect(animate.mock.calls[2]).toEqual(animate.mock.calls[0])
    fireEvent.pointerLeave(host)
    expect(animate.mock.results[2].value.cancel).not.toHaveBeenCalled()
    await advance(710)
    fireEvent.focusIn(create, { relatedTarget: join })
    expect(animate).toHaveBeenCalledTimes(4)
    fireEvent.focusIn(join, { relatedTarget: document.body })
    expect(animate).toHaveBeenCalledTimes(6)
  })

  it('reserves motion for one visible focus and cancels immediately when reduced motion is enabled', async () => {
    const animate = browserMotion()
    const listeners = new EventTarget()
    const media = Object.assign(listeners, { matches: false })
    vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList)
    const { container } = render(
      <>
        <div data-crafted-host=""><CraftedSpot kind="paper-plane" /></div>
        <div data-crafted-host=""><CraftedSpot kind="scan-sheet" /></div>
      </>
    )
    const second = container.children[1]
    await advance(25)
    fireEvent.pointerEnter(second)
    expect(animate).toHaveBeenCalledTimes(2)
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(animate.mock.results[0].value.cancel).toHaveBeenCalledOnce()
    fireEvent.pointerEnter(container.children[0])
    await advance(800)
    expect(animate).toHaveBeenCalledTimes(2)
  })
})
