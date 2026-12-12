import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DataTable } from './DataView'
import { useScrollTabStop } from './useScrollTabStop'

afterEach(() => vi.unstubAllGlobals())

it('只给横向溢出的只读表格增加停靠点，内容或窗口变化后重新测量', () => {
  const disconnect = vi.fn()
  const observe = vi.fn()
  let measure: () => void
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { measure = callback }
    observe = observe
    disconnect = disconnect
  })
  const props = {
    caption: '积分排名',
    columns: [{ id: 'name', header: '战队', render: (team: string) => team }],
    rowKey: (team: string) => team,
    rows: ['墨线'],
  }
  const { rerender } = render(<DataTable {...props} />)
  const table = screen.getByRole('table')
  const region = table.parentElement!
  expect(observe).toHaveBeenCalledWith(table)
  expect(observe).toHaveBeenCalledWith(region)
  expect(region).not.toHaveAttribute('tabindex')
  Object.defineProperty(region, 'scrollWidth', { value: 800 })
  Object.defineProperty(region, 'clientWidth', { value: 370, configurable: true })
  act(() => measure())
  expect(screen.getByRole('region', { name: '积分排名，可横向滚动' })).toHaveAttribute('tabindex', '0')
  Object.defineProperty(region, 'clientWidth', { value: 840 })
  act(() => measure())
  expect(region).not.toHaveAttribute('tabindex')
  rerender(<DataTable {...props} onRowClick={vi.fn()} />)
  expect(disconnect).toHaveBeenCalled()
  expect(screen.getByRole('row', { name: '墨线' })).toHaveAttribute('tabindex', '0')
})

it('在没有 ResizeObserver 的浏览器中也能按可滚动高度更新预览焦点', () => {
  vi.stubGlobal('ResizeObserver', undefined)
  function Preview() {
    const scroll = useScrollTabStop('vertical')
    return <aside aria-label="章节预览" {...scroll} />
  }
  render(<Preview />)
  const preview = screen.getByRole('complementary')
  Object.defineProperty(preview, 'scrollHeight', { value: 600 })
  fireEvent.resize(window)
  expect(preview).toHaveAttribute('tabindex', '0')
  Object.defineProperty(preview, 'clientHeight', { value: 600 })
  fireEvent.resize(window)
  expect(preview).not.toHaveAttribute('tabindex')
})
