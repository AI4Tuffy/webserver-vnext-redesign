import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAdminQueryState } from './useAdminQueryState'

function mount(entries = ['/admin/users?page=4&groupId=701'], scope: 'all' | 'currentPage' = 'all') {
  function History({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={entries}>{children}</MemoryRouter>
  }
  return renderHook(() => ({ ...useAdminQueryState(30, scope), navigate: useNavigate() }), { wrapper: History }).result
}

describe('管理列表搜索与导航', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('赛事只按当前页过滤，输入关键词和切换赛制均保留本页', () => {
    const result = mount(['/admin/games?page=3'], 'currentPage')
    act(() => { result.current.setQuery('结业展') })
    act(() => { result.current.update({ type: 'Mixed' }) })
    act(() => { vi.advanceTimersByTime(300) })
    expect(Object.fromEntries(result.current.params)).toEqual({ page: '3', q: '结业展', type: 'Mixed' })
  })

  it('同一轮翻页和输入保留草稿，连续搜索最后只提交一次并重置到第一页', () => {
    const result = mount()
    act(() => {
      result.current.update({ page: 2 }, { resetPage: false })
      result.current.setQuery('苏')
    })
    expect(result.current.page).toBe(2)
    expect(result.current.query).toBe('苏')
    act(() => { vi.advanceTimersByTime(170) })
    act(() => { result.current.setQuery('苏砚') })
    act(() => { vi.advanceTimersByTime(170) })
    expect(result.current.params.has('q')).toBe(false)
    act(() => { vi.advanceTimersByTime(100) })
    expect(result.current.query).toBe('苏砚')
    expect(result.current.params.get('q')).toBe('苏砚')
    expect(result.current.params.get('groupId')).toBe('701')
    expect(result.current.page).toBe(1)
  })

  it('同时修改角色和分组时合并筛选，并保留刚输入的搜索词', () => {
    const result = mount()
    act(() => { result.current.setQuery('  苏砚  ') })
    act(() => {
      result.current.update({ role: 'Teacher' })
      result.current.update({ groupId: 702 })
    })
    expect(result.current.query).toBe('  苏砚  ')
    act(() => { vi.advanceTimersByTime(300) })
    expect(Object.fromEntries(result.current.params)).toEqual({ q: '苏砚', role: 'Teacher', groupId: '702' })
    act(() => { result.current.setQuery('') })
    act(() => { vi.advanceTimersByTime(300) })
    expect(Object.fromEntries(result.current.params)).toEqual({ role: 'Teacher', groupId: '702' })
  })

  it('前进后退取消尚未提交的搜索，即使两条历史记录的关键词相同', () => {
    const result = mount(['/admin/users?q=山', '/admin/users?q=山&page=2'])
    act(() => { result.current.setQuery('山水') })
    act(() => { void result.current.navigate(-1) })
    act(() => { vi.advanceTimersByTime(500) })
    expect(result.current.query).toBe('山')
    expect(result.current.page).toBe(1)
    act(() => { void result.current.navigate(1) })
    expect(result.current.page).toBe(2)
    expect(result.current.query).toBe('山')
  })
})
