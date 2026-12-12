import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AdminSystemPage } from './AdminSystemPage'

const load = vi.hoisted(() => vi.fn())
vi.mock('./useAdminSystem', () => ({ useAdminSystem: load }))

describe('系统配置状态', () => {
  it('无配置时禁止用空表单覆盖服务端，加载成功后保留未提交草稿', () => {
    const mutate = vi.fn()
    load.mockReturnValue({ error: new Error('连接不可用'), mutate })
    const view = render(<AdminSystemPage />)
    expect(screen.queryByLabelText('平台标题')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(mutate).toHaveBeenCalledOnce()

    const config = { globalConfig: { title: '平台' }, accountPolicy: {}, containerPolicy: {} }
    load.mockReturnValue({ config, mutate })
    view.rerender(<AdminSystemPage />)
    fireEvent.change(screen.getByLabelText('平台标题'), { target: { value: '草稿' } })
    load.mockReturnValue({ config, mutate, error: new Error('连接超时') })
    view.rerender(<AdminSystemPage />)
    expect(screen.getByLabelText('平台标题')).toHaveValue('草稿')
    expect(screen.getByText(/当前显示上次读取的数据/)).toBeVisible()
  })
})
