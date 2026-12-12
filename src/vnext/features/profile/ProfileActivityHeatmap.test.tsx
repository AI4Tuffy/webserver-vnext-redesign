import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ProfileActivityHeatmap } from './ProfileActivityHeatmap'

it('窄屏活动日历在近 14 周和全年之间切换，日期与汇总同步', () => {
  const media = Object.assign(new EventTarget(), { matches: true })
  const query = vi.spyOn(window, 'matchMedia').mockReturnValue(media as MediaQueryList & EventTarget)
  const sample = { ctf: 2, training: 1, total: 3, theory: 0, awdp: 0, penetration: 0 }
  const points = ['2025-01-01', '2025-12-31'].map((date) => ({ ...sample, date }))
  try {
    render(
      <ProfileActivityHeatmap from="2025-01-01" to="2025-12-31" points={points} failed={false} loading={false} />
    )
    expect(screen.getByText('活跃 1 天 · 3 项活动')).toBeVisible()
    const recent = screen.getByRole('group', { name: /近 14 周活动热力图/ })
    expect(recent.children).toHaveLength(14 * 7)
    fireEvent.click(screen.getByRole('button', { name: '近一年' }))
    expect(screen.getByText('活跃 2 天 · 6 项活动')).toBeVisible()
    const annual = screen.getByRole('group', { name: /近一年活动热力图/ })
    expect(annual.querySelectorAll('button')).toHaveLength(365)
    expect(annual.querySelector('button')).toHaveAccessibleName('1月1日 · 共 3 项 · CTF 2 · 培训 1')
  } finally {
    query.mockRestore()
  }
})
