import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { DiscreteFilter } from './DiscreteFilter'
import { ToolbarDisclosure } from './ToolbarDisclosure'
import {
  DataTable,
  EditorialPlate,
  HairlineItem,
  HairlineList,
  PageHeader,
  SearchInput,
  SpecItem,
  SpecStrip,
} from './index'

describe('unified shared UI kit', () => {
  it('renders PageHeader with optional eyebrow', () => {
    const { rerender } = render(<PageHeader description="平台说明" title="平台公告" />)
    expect(screen.getByRole('heading', { name: '平台公告' })).toBeVisible()
    expect(screen.queryByText('NOTICE ARCHIVE')).toBeNull()

    rerender(<PageHeader eyebrow="ARCHIVE" title="平台公告" />)
    expect(screen.getByText('ARCHIVE')).toBeVisible()
  })

  it('supports controlled SearchInput and clear action', () => {
    const onValueChange = vi.fn()
    render(<SearchInput label="搜索题目" onValueChange={onValueChange} value="heap" />)

    const input = screen.getByRole('searchbox', { name: '搜索题目' })
    expect(input).toHaveValue('heap')
    fireEvent.click(screen.getByRole('button', { name: '清空搜索题目' }))
    expect(onValueChange).toHaveBeenCalledWith('')
    expect(input).toHaveFocus()
  })

  it('propagates discrete stops, announces the new value and resets to the first stop', () => {
    function FilterExample() {
      const [index, setIndex] = useState(1)
      return (
        <DiscreteFilter
          fieldLabel="显示密度"
          index={index}
          label="密度"
          onSelect={setIndex}
          options={['默认', '紧凑', '舒展']}
        />
      )
    }
    render(<FilterExample />)

    const trigger = screen.getByRole('button', { name: '密度 紧凑' })
    const slider = screen.getByRole('slider', { name: '显示密度', hidden: true })
    expect(slider.closest('[popover]')?.id).toBe(trigger.getAttribute('popovertarget'))
    expect(slider).toHaveAttribute('max', '2')
    expect(slider).toHaveAttribute('step', '1')

    fireEvent.change(slider, { target: { value: '2' } })
    expect(slider).toHaveAttribute('aria-valuetext', '舒展')
    expect(trigger).toHaveAccessibleName('密度 舒展')
    fireEvent.click(screen.getByRole('button', { name: '重置密度', hidden: true }))
    expect(slider).toHaveValue('0')
    expect(trigger).toHaveAccessibleName('密度 默认')
  })

  it('opens a toolbar disclosure by keyboard and returns focus to its trigger on Escape or action', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(
      <ToolbarDisclosure heading="用户资料" icon={null} label="账户菜单" onOpen={onOpen}>
        {(close) => <button onClick={close}>完成</button>}
      </ToolbarDisclosure>
    )
    const trigger = screen.getByRole('button', { name: '账户菜单' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: '完成' })).toBeNull()
    await user.tab()
    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('用户资料')).toBeVisible()
    await user.tab()
    expect(screen.getByRole('button', { name: '完成' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    await user.click(screen.getByRole('button', { name: '完成' }))
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(onOpen).toHaveBeenCalledTimes(2)
  })

  it('dismisses a toolbar disclosure on outside pointer or focus without stealing that focus', async () => {
    const user = userEvent.setup()
    render(
      <>
        <ToolbarDisclosure icon={null} label="通知">
          {() => <a href="/notifications">全部通知</a>}
        </ToolbarDisclosure>
        <button>稍后处理</button>
      </>
    )
    const trigger = screen.getByRole('button', { name: '通知' })
    const outside = screen.getByRole('button', { name: '稍后处理' })
    await user.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    await user.tab()
    expect(screen.getByRole('link', { name: '全部通知' })).toHaveFocus()
    await user.tab()
    expect(outside).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('renders SpecStrip metrics and HairlineList sibling-dimming metadata', () => {
    render(
      <MemoryRouter>
        <SpecStrip density="comfortable">
          <SpecItem label="赛制" tone="accent" value="团队赛" />
          <SpecItem detail="活跃队伍" label="已报名" value={42} />
        </SpecStrip>
        <HairlineList aria-label="公告目录" dimSiblings>
          <HairlineItem meta="2026-11-27" summary="发布摘要" title="比赛开启公告" to="/posts/1" />
        </HairlineList>
      </MemoryRouter>
    )

    expect(screen.getByText('团队赛')).toBeVisible()
    expect(screen.getByText('42')).toBeVisible()
    const list = screen.getByRole('list', { name: '公告目录' })
    expect(list).toHaveAttribute('data-dim-siblings', 'true')
    expect(screen.getByRole('link', { name: /比赛开启公告/ })).toHaveAttribute('href', '/posts/1')
  })

  it('keeps Enter and Space on a row action independent of row activation', async () => {
    const user = userEvent.setup()
    const edit = vi.fn()
    const copy = vi.fn()
    render(
      <DataTable
        caption="题目"
        columns={[{ id: 'actions', header: '操作', render: () => <button onClick={copy}>复制</button> }]}
        onRowClick={edit}
        rowKey={(id) => id}
        rows={[1]}
      />
    )
    await user.tab()
    await user.keyboard('{Enter} ')
    expect(edit).toHaveBeenCalledTimes(2)
    await user.tab()
    await user.keyboard('{Enter} ')
    expect(copy).toHaveBeenCalledTimes(2)
    expect(edit).toHaveBeenCalledTimes(2)
  })

  it('renders DataTable and EditorialPlate slot with static override', () => {
    render(
      <>
        <DataTable
          caption="节点表"
          columns={[{ id: 'name', header: '名称', sticky: true, render: (row: { id: number; name: string }) => row.name }]}
          rowClassName={(row) => row.id === 1 ? 'current-node' : undefined}
          rowKey={(row) => row.id}
          rows={[{ id: 1, name: 'node-alpha' }, { id: 2, name: 'node-beta' }]}
        />
        <EditorialPlate alt="训练配图" slot="module-training" staticSrc="/cover.webp" />
      </>
    )

    expect(screen.getByRole('columnheader', { name: '名称' })).toHaveAttribute('data-sticky', 'true')
    expect(screen.getByRole('cell', { name: 'node-alpha' })).toHaveAttribute('data-sticky', 'true')
    expect(screen.getByRole('row', { name: 'node-alpha' })).toHaveClass('current-node')
    expect(screen.getByRole('row', { name: 'node-beta' })).not.toHaveClass('current-node')
    expect(screen.getByRole('img', { name: '训练配图' })).toHaveAttribute('src', '/cover.webp')
  })
})
