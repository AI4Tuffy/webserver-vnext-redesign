import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { GameType } from '@Api'
import { GameWorkspaceBar, type ConnectionState } from './GameWorkspaceBar'

const game = { title: '冬季公开赛', gameType: GameType.Mixed, start: Date.now() - 10000, end: Date.now() + 60_000 }

function bar(connection: ConnectionState) {
  return (
    <MemoryRouter initialEntries={['/games/1/scoreboard']}>
      <GameWorkspaceBar game={game} id={1} connection={connection} />
    </MemoryRouter>
  )
}

describe('比赛上下文条', () => {
  it('在同一个顶栏包含赛事返回、当前模块和计时，连接正常时不打扰阅读', () => {
    render(bar('connected'))
    const header = within(screen.getByRole('banner', { name: '比赛工作区' }))
    expect(header.getByRole('link', { name: '返回赛事详情，冬季公开赛' })).toHaveAttribute('href', '/games/1')
    expect(header.getByRole('navigation', { name: '比赛模块' })).toContainElement(
      header.getByRole('link', { name: '积分榜', current: 'page' })
    )
    expect(header.getByRole('timer')).toHaveAccessibleName(/距离结束/)
    expect(header.queryByRole('status')).toBeNull()
  })

  it('在连接、重连和离线期间给出提示，恢复连接时移除', () => {
    const view = render(bar('connecting'))
    expect(screen.getByRole('status')).toHaveTextContent('连接中')
    view.rerender(bar('reconnecting'))
    expect(screen.getByRole('status')).toHaveTextContent('重连中')
    view.rerender(bar('offline'))
    expect(screen.getByRole('status')).toHaveTextContent('离线')
    view.rerender(bar('connected'))
    expect(screen.queryByRole('status')).toBeNull()
  })
})
