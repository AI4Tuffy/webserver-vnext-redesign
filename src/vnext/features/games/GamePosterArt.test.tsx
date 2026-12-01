import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { linePosterIcon, posterSeed } from '../../shared/art/spot'
import { GamePoster, GamePosterArt } from './GamePosterArt'

describe('GamePosterArt', () => {
  it('draws hand-drawn icon tiles tinted by game status, without badge filters', () => {
    const { container } = render(
      <>
        <GamePosterArt seed={0} status="ongoing" />
        <GamePosterArt seed={1} status="upcoming" />
        <GamePosterArt seed={2} status="ended" />
      </>
    )

    const tiles = [...container.querySelectorAll('[data-palette]')]
    expect(tiles.map((tile) => tile.getAttribute('data-palette'))).toEqual(['peach', 'sky', 'sand'])
    tiles.forEach((tile) => expect(tile.querySelector('svg')).toHaveAttribute('aria-hidden', 'true'))
    expect(container.querySelector('filter')).toBeNull()
  })

  it('uses a real poster when supplied and recovers when the upload changes', () => {
    const { container, rerender } = render(<GamePoster seed={0} src="/one" status="ongoing" />)
    fireEvent.error(screen.getByRole('img'))
    expect(container.querySelector('[data-palette="peach"]')).not.toBeNull()
    rerender(<GamePoster seed={0} src="/two" status="upcoming" />)
    expect(screen.getByRole('img')).toHaveAttribute('src', '/two')
  })

  it('never repeats the icon for neighbouring seeds and derives stable seeds from text', () => {
    for (let seed = 0; seed < 10; seed += 1) {
      expect(linePosterIcon('game', seed)).not.toBe(linePosterIcon('game', seed + 1))
      expect(linePosterIcon('course', seed)).not.toBe(linePosterIcon('course', seed + 1))
    }
    expect(posterSeed('HTTP 与 Web 基础')).toBe(posterSeed('HTTP 与 Web 基础'))
    expect(posterSeed('a')).not.toBe(posterSeed('b'))
  })
})
