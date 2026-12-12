import { fireEvent, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TeamAvatar } from './TeamAvatar'

it('用队伍编号生成稳定的大小队徽，上传头像优先且在地址变化时重试', () => {
  const team = { id: 12, name: '摄影小组' }
  const view = render(<TeamAvatar team={team} />)
  const svg = () => view.container.querySelector('svg')?.innerHTML
  const first = svg()
  expect(first).toBeTruthy()
  view.rerender(<TeamAvatar team={team} large />)
  expect(svg()).toEqual(first)
  view.rerender(<TeamAvatar team={{ ...team, id: 13 }} />)
  const second = svg()
  view.rerender(<TeamAvatar team={{ ...team, id: 14 }} />)
  expect(new Set([first, second, svg()]).size).toBe(3)
  view.rerender(<TeamAvatar team={{ ...team, avatar: '/old.png' }} />)
  expect(svg()).toBeUndefined()
  fireEvent.error(view.container.querySelector('img')!)
  expect(svg()).toEqual(first)
  view.rerender(<TeamAvatar team={{ ...team, avatar: '/new.png' }} />)
  expect(view.container.querySelector('img')).toHaveAttribute('src', '/new.png')
})
