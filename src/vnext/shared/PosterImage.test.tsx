import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DataState, PosterImage } from './Primitives'
import { coursePoster } from './art/coursePoster'

describe('editorial placeholders', () => {
  it('uses the first recognised course tag and rotates unclassified covers', () => {
    expect(coursePoster(['基础', '二进制逆向'], 0)).toEqual({ icon: 'reverse', palette: 'lavender' })
    expect(coursePoster(['密码学'], 7).icon).toBe('crypto')
    const covers = Array.from({ length: 5 }, (_, index) => coursePoster(undefined, index))
    expect(new Set(covers.map((cover) => cover.icon)).size).toBe(4)
    expect(new Set(covers.map((cover) => cover.palette)).size).toBe(5)
  })

  it('retains uploaded art, falls back on error and retries a different URL', () => {
    const { container, rerender } = render(<PosterImage alt="课程封面" src="/one" tags={['取证']} />)
    fireEvent.error(screen.getByAltText('课程封面'))
    expect(container.querySelector('[data-line-spot="forensics"]')).not.toBeNull()
    rerender(<PosterImage alt="课程封面" src="/two" />)
    expect(screen.getByAltText('课程封面')).toHaveAttribute('src', '/two')
  })

  it('keeps state art decorative and shows loading separately', () => {
    const { container, rerender } = render(<DataState spot="unlock-key" title="登录后查看" />)
    expect(container.querySelector('[data-crafted-spot="unlock-key"]')).toHaveAttribute('aria-hidden', 'true')
    rerender(<DataState loading />)
    expect(container.querySelector('[data-crafted-spot]')).toBeNull()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
