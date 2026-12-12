import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CursorPaginationBar, PaginationBar } from './CatalogPagination'

it('区分本页筛选和全站记录数，零匹配也能继续翻页', () => {
  const next = vi.fn()
  const view = render(<PaginationBar page={1} pageCount={1} total={6} pageMatches={1} onPageChange={next} />)
  expect(screen.getByText('本页匹配 1 条 · 共 6 条')).toBeVisible()
  expect(screen.queryByRole('button', { name: '下一页' })).toBeNull()
  view.rerender(<PaginationBar page={2} pageCount={4} total={105} pageMatches={0} onPageChange={next} />)
  expect(screen.getByText('本页匹配 0 条 · 共 105 条')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '下一页' }))
  expect(next).toHaveBeenCalledWith(3)
  view.rerender(<PaginationBar page={1} pageCount={1} total={6} onPageChange={next} />)
  expect(screen.getByText('6 条记录')).toBeVisible()
})

it('没有服务端总数时只显示当前页匹配条数', () => {
  const props = { page: 1, onPrevious: vi.fn(), onNext: vi.fn(), label: '部署队列分页' }
  const view = render(<CursorPaginationBar {...props} hasNext pageMatches={3} />)
  expect(screen.getByRole('navigation', { name: props.label })).toHaveTextContent('本页匹配 3 条')
  fireEvent.click(screen.getByRole('button', { name: '下一页' }))
  expect(props.onNext).toHaveBeenCalledOnce()
  view.rerender(<CursorPaginationBar {...props} hasNext={false} pageMatches={0} />)
  expect(screen.getByText('本页匹配 0 条')).toBeVisible()
  expect(screen.queryByRole('navigation')).toBeNull()
})
