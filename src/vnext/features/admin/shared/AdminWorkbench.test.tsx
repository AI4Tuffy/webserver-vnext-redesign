import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AdminIconAction, AdminListTable, AdminLoadError, DataTable, type AdminDataColumn } from './AdminWorkbench'

interface TestRow {
  id: number
  name: string
}

const rows: TestRow[] = [{ id: 1, name: 'worker-01' }]

describe('DataTable', () => {
  it('activates clickable rows with pointer and keyboard input', () => {
    const onRowClick = vi.fn()
    const columns: AdminDataColumn<TestRow>[] = [{ id: 'name', header: '节点', render: (row) => row.name }]
    render(
      <DataTable caption="节点列表" columns={columns} onRowClick={onRowClick} rowKey={(row) => row.id} rows={rows} />
    )

    const row = screen.getByRole('row', { name: 'worker-01' })
    fireEvent.click(row)
    fireEvent.keyDown(row, { key: 'Enter' })
    fireEvent.keyDown(row, { key: ' ' })

    expect(onRowClick).toHaveBeenCalledTimes(3)
    expect(onRowClick).toHaveBeenLastCalledWith(rows[0])
  })

  it('does not activate the row when an embedded control is clicked', () => {
    const onRowClick = vi.fn()
    const onAction = vi.fn()
    const columns: AdminDataColumn<TestRow>[] = [
      { id: 'name', header: '节点', render: (row) => row.name },
      {
        id: 'action',
        header: '操作',
        render: () => (
          <button onClick={onAction} type="button">
            查看
          </button>
        ),
      },
    ]
    render(
      <DataTable caption="节点列表" columns={columns} onRowClick={onRowClick} rowKey={(row) => row.id} rows={rows} />
    )

    const row = screen.getByRole('row', { name: 'worker-01 查看' })
    fireEvent.click(within(row).getByRole('button', { name: '查看' }))

    expect(onAction).toHaveBeenCalledOnce()
    expect(onRowClick).not.toHaveBeenCalled()
  })
})

describe('窄屏管理表格', () => {
  it('保留标识、状态与操作，辅助字段折入首列且不触发行激活', () => {
    const media = window.matchMedia('(max-width: 700px)')
    const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue({ ...media, matches: true })
    const open = vi.fn()
    const edit = vi.fn()
    try {
      render(
        <AdminListTable
          caption="状态列表"
          columns={[
            { id: 'name', header: '名称', render: (row) => row.name },
            { id: 'state', header: '节点状态', render: () => '在线' },
            { id: 'ports', header: '端口', visibility: 'desktop', render: () => '仅桌面字段' },
            {
              id: 'actions',
              header: '操作',
              render: () => (
                <AdminIconAction label="编辑" onClick={edit}>
                  编辑
                </AdminIconAction>
              ),
            },
          ]}
          onRowClick={open}
          rowKey={(row) => row.id}
          rows={rows}
        />
      )
      expect(screen.getAllByRole('columnheader')).toHaveLength(2)
      const firstCell = screen.getAllByRole('cell')[0]
      expect(firstCell).toHaveTextContent('worker-01')
      expect(firstCell).toHaveTextContent('节点状态在线')
      expect(screen.queryByText('仅桌面字段')).not.toBeInTheDocument()
      const action = screen.getByRole('button', { name: '编辑' })
      fireEvent.keyDown(action, { key: 'Enter' })
      fireEvent.click(action)
      expect(edit).toHaveBeenCalledOnce()
      expect(open).not.toHaveBeenCalled()
    } finally {
      matchMedia.mockRestore()
    }
  })
})

it('仅关联请求失败时可以单独重试，不将成功读取的主列表说成缓存', () => {
  const retry = vi.fn()
  render(<AdminLoadError error={new Error('服务不可用')} inline retry={retry} title="赛区列表加载失败" />)
  expect(screen.getByRole('alert')).toHaveTextContent('赛区列表加载失败。服务不可用')
  expect(screen.queryByText(/上次读取/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '重试' }))
  expect(retry).toHaveBeenCalledOnce()
})
