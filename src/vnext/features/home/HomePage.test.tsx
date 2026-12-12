import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { HomePage } from './HomePage'

const account = vi.hoisted(() => vi.fn())
const summary = vi.hoisted(() => vi.fn())
vi.mock('../account/useCurrentAccount', () => ({ useCurrentAccount: account }))
vi.mock('./homeApi', () => ({ useHomeAccountSummary: summary }))
vi.mock('./HomeFootprint', () => ({ HomeFootprint: () => null }))
vi.mock('./HomeRecentProjects', () => ({ HomeRecentProjects: () => null }))
vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))

describe('home page', () => {
  it('links to public areas without requesting account history and replays only the animated layers', () => {
    account.mockReturnValue({ user: null })
    const { container } = render(<MemoryRouter><HomePage /></MemoryRouter>)
    expect(summary).not.toHaveBeenCalled()
    expect(screen.getAllByRole('link').map((node) => node.getAttribute('href'))).toEqual([
      '/games', '/account/login?returnUrl=%2F', '/training', '/practice', '/teams',
    ])
    const drawing = screen.getByRole('img', { name: /信号采样与夺旗/ })
    const relief = container.querySelector('[data-slot=home-hero] svg[aria-hidden=true]')
    expect(relief).toBeTruthy()
    const wave = drawing.querySelector('[pathLength]')
    expect(wave).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /重播插画/ }))
    expect(drawing).toBeInTheDocument()
    expect(relief).toBeInTheDocument()
    expect(wave).not.toBeInTheDocument()
    expect(container.querySelector('image, img')).toBeNull()
  })

  it('uses the first usable account destination and omits a missing destination', () => {
    account.mockReturnValue({ user: { userName: '林', userId: '12' } })
    summary.mockReturnValue({ data: { continueItems: [
      { title: '外部链接', route: '//outside.invalid' },
      { kind: 'training', title: '读图', subtitle: '第一章', route: '/training/courses/2?part=4#intro' },
    ] } })
    const view = render(<MemoryRouter><HomePage /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: /，林/ })).toBeVisible()
    expect(screen.getByRole('link', { name: /继续学习.*读图.*第一章/ })).toHaveAttribute('href', '/training/courses/2?part=4#intro')
    summary.mockReturnValue({ data: { continueItems: [] } })
    view.rerender(<MemoryRouter><HomePage /></MemoryRouter>)
    expect(screen.queryByRole('link')).toBeNull()
  })
})
