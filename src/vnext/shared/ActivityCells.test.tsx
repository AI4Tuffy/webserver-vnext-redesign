import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ActivityCells } from './ActivityCells'

const cells = Array.from({ length: 21 }, (_, day) => ({
  key: 'day' + day,
  label: day > 0 && day < 18 ? '第' + day + '天' : undefined,
  level: day % 5,
}))

describe('activity calendar', () => {
  it('skips padding cells, moves across weeks in one tab stop and restores the summary', async () => {
    const user = userEvent.setup()
    render(<><ActivityCells cells={cells} label="学习记录" summary="本月" /><a href="/more">详情</a></>)
    const days = screen.getAllByRole('button')
    expect(days).toHaveLength(17)
    await user.tab()
    expect(days[16]).toHaveFocus()
    await user.keyboard('{ArrowLeft}{ArrowDown}')
    expect(days[10]).toHaveFocus()
    expect(screen.getByText('第11天')).toBeVisible()
    await user.keyboard('{Home}{ArrowUp}')
    expect(days[0]).toHaveFocus()
    await user.keyboard('{End}{ArrowUp}{Escape}')
    expect(days[15]).toHaveFocus()
    expect(screen.getByText('本月')).toBeVisible()
    await user.tab()
    expect(screen.getByRole('link')).toHaveFocus()
    await user.tab({ shift: true })
    expect(days[15]).toHaveFocus()
    await user.tab()
    expect(screen.getByText('本月')).toBeVisible()
  })

  it('previews days on hover and resets when the visible date range changes', () => {
    const view = render(<ActivityCells cells={cells} label="近期" summary="摘要" />)
    const group = screen.getByRole('group')
    const [first, second] = screen.getAllByRole('button')
    fireEvent.click(first)
    fireEvent.pointerEnter(second)
    expect(screen.getByText('第2天')).toBeVisible()
    fireEvent.pointerLeave(group)
    expect(screen.getByText('第1天')).toBeVisible()
    view.rerender(<ActivityCells cells={cells.slice(7)} label="近期" summary="摘要" />)
    expect(screen.getByText('摘要')).toBeVisible()
    expect(screen.getByRole('button', { name: '第17天' })).toHaveAttribute('tabindex', '0')
  })
})
