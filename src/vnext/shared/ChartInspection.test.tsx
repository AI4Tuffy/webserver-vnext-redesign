import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { GrowthPlot } from './GrowthPlot'
import { SkillRadar } from './SkillRadar'

const points = Array.from({ length: 10 }, (_, i) => ({
  date: '2026-05-' + String(i + 1).padStart(2, '0'), cumulativeSolved: i + 1, delta: 1,
}))

it('空数据不提供无效的图表焦点', () => {
  render(<><GrowthPlot trend={[]} /><SkillRadar activeId={null} axes={[]} label="类别" onInspect={vi.fn()} /></>)
  expect(screen.queryByRole('img')).toBeNull()
})

it('趋势图按日、周和边界移动，切换到更短的时间窗后保持有效读数', () => {
  const view = render(<GrowthPlot trend={points} timeline />)
  const chart = screen.getByRole('img')
  const check = (n: number) => expect(chart).toHaveAccessibleName(expect.stringContaining('共 ' + n + ' 题'))
  check(10)
  fireEvent.keyDown(chart, { key: 'PageUp' })
  check(3)
  fireEvent.keyDown(chart, { key: 'Home' })
  fireEvent.keyDown(chart, { key: 'ArrowLeft' })
  check(1)
  fireEvent.keyDown(chart, { key: 'PageDown' })
  fireEvent.keyDown(chart, { key: 'ArrowRight', ctrlKey: true })
  check(8)
  fireEvent.keyDown(chart, { key: 'End' })
  check(10)
  view.rerender(<GrowthPlot trend={points.slice(0, 2)} timeline />)
  check(2)
})

it('单次触摸即可读取趋势起点和雷达方向，雷达中心不误跳', () => {
  const inspect = vi.fn()
  const axes = ['北', '东', '南', '西'].map((id) => ({ id, label: id, radarValue: 50 }))
  render(<><GrowthPlot trend={points} /><SkillRadar activeId="北" axes={axes} label="方向" onInspect={inspect} /></>)
  const [trend, radar] = screen.getAllByRole('img')
  for (const node of [trend, radar]) vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 200))
  fireEvent.pointerDown(trend, { pointerType: 'touch', clientX: 0 })
  expect(trend).toHaveAccessibleName(/共 1 题/)
  fireEvent.pointerDown(radar, { pointerType: 'touch', clientX: 100, clientY: 100 })
  expect(inspect).not.toHaveBeenCalled()
  fireEvent.pointerDown(radar, { pointerType: 'touch', clientX: 160, clientY: 100 })
  expect(inspect).toHaveBeenCalledWith('东')
  fireEvent.keyDown(radar, { key: 'ArrowLeft' })
  expect(inspect).toHaveBeenLastCalledWith('西')
  fireEvent.keyDown(radar, { key: 'Home' })
  expect(inspect).toHaveBeenLastCalledWith('北')
})
