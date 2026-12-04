import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChallengeCategory, SubmissionType } from '@Api'
import { ChallengesPage } from './ChallengesPage'

const state = vi.hoisted(() => ({
  solves: [] as { id: number; flagId: number; type: string }[],
  notices: [] as { id: number; time: number; type: string; values: string[] }[],
}))

const summaries = [
  {
    id: 1,
    title: '双轨校准',
    score: 100,
    category: ChallengeCategory.Web,
    totalFlags: 2,
    solved: 4,
    bloods: ['甲队', '乙队', '丙队', '丁队'].map((name, i) => ({ id: i + 1, name, submitTimeUtc: 1000 * (i + 1) })),
  },
  {
    id: 2,
    title: '单轨校准',
    score: 25,
    category: ChallengeCategory.Web,
    totalFlags: 1,
    solved: 1,
    bloods: [],
  },
]

vi.mock('@Hooks/useConfig', () => ({ useConfig: () => ({ config: {} }) }))
vi.mock('../workspace/GameWorkspaceShell', () => ({
  useGameWorkspace: () => ({ gameId: 1, game: {}, notices: state.notices, revision: 0 }),
  formatWorkspaceNotice: (notice: { values: string[] }) => notice.values[0],
}))
vi.mock('../gamePlayerApi', () => ({
  useGameChallengeCatalog: () => ({
    data: { challenges: { WEB: summaries }, rank: { solvedChallenges: state.solves } },
  }),
  useGameChallenge: (_game: number, id: number) => ({
    data: {
      ...summaries[id - 1],
      content: '## 题目说明\n\n观察今日的读数。',
      flags: id === 1 ? [{ id: 11 }, { id: 12 }] : [],
    },
  }),
}))
function show(id: number) {
  render(
    <MemoryRouter initialEntries={[`/games/1/challenges?challenge=${id}`]}>
      <ChallengesPage />
    </MemoryRouter>
  )
}
beforeEach(() => {
  state.solves = []
  state.notices = []
})

describe('赛题工作台', () => {
  it('单 Flag 完成后收起表单，题单按完整解出的题数计数', () => {
    state.solves = [{ id: 2, flagId: 20, type: SubmissionType.Normal }]
    show(2)
    const desk = within(screen.getByRole('article'))
    expect(desk.getByRole('status')).toHaveTextContent('本题已解出 · 已计入团队总分')
    expect(desk.getAllByText(/本题已解出|已完成/)).toHaveLength(1)
    expect(desk.queryByRole('list', { name: '率先解题的队伍' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Flag 内容' })).toBeNull()
    expect(screen.queryByRole('button', { name: '提交' })).toBeNull()
    const catalog = within(screen.getByRole('complementary', { name: '题目目录' }))
    expect(catalog.getByRole('button', { name: /^Web\s*已解 1，共 2 题$/ })).toBeInTheDocument()
    fireEvent.click(catalog.getByLabelText('隐藏已解题目'))
    expect(catalog.queryByRole('button', { name: /单轨校准/ })).toBeNull()
    expect(catalog.getByRole('button', { name: /双轨校准/ })).toBeInTheDocument()
    expect(catalog.getByRole('button', { name: /^Web\s*已解 1，共 2 题$/ })).toBeInTheDocument()
  })
  it('多 Flag 部分完成时只锁定已解步骤，重复记录不算新解，最后一项解出才收起输入框', () => {
    state.solves = [
      { id: 1, flagId: 11, type: SubmissionType.Normal },
      { id: 1, flagId: 11, type: SubmissionType.Normal },
      { id: 1, flagId: 12, type: SubmissionType.Unaccepted },
    ]
    show(1)
    expect(screen.getByRole('button', { name: 'Flag 1，已解出' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Flag 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('textbox', { name: 'Flag 内容' })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^Web\s*已解 0，共 2 题$/ })).toBeInTheDocument()
  })
  it('多 Flag 全部完成后在作答位置显示回执', () => {
    state.solves = [
      { id: 1, flagId: 11, type: SubmissionType.Normal },
      { id: 1, flagId: 12, type: SubmissionType.Normal },
    ]
    show(1)
    expect(screen.getByRole('status')).toHaveTextContent('本题已解出')
    expect(screen.queryByRole('textbox', { name: 'Flag 内容' })).toBeNull()
  })
  it('题头只列前三支队伍，赛况通知在抽屉内阅读', () => {
    state.notices = [{ id: 1, time: 1000, type: 'Normal', values: ['请留意材料更新。'] }]
    show(1)
    const head = within(screen.getByRole('heading', { level: 1 }).closest('header')!)
    expect(head.getByText('100 分')).toBeInTheDocument()
    expect(head.getByText('4 队解出')).toBeInTheDocument()
    expect(head.getByText('首解')).toBeInTheDocument()
    const firstTeams = within(head.getByRole('list', { name: '率先解题的队伍' }))
    const items = firstTeams.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    for (const [index, name] of ['甲队', '乙队', '丙队'].entries()) {
      expect(items[index]).toHaveTextContent(name)
    }
    expect(head.getByText('(+1 队)')).toBeInTheDocument()
    expect(head.queryByText('丁队')).toBeNull()
    expect(screen.getByRole('heading', { name: '题目说明' }).parentElement).toHaveAttribute('data-compact-headings')
    const form = within(screen.getByRole('region', { name: '提交 Flag' }))
    expect(form.getByRole('button', { name: '提交' })).toBeDisabled()
    fireEvent.change(form.getByRole('textbox', { name: 'Flag 内容' }), { target: { value: '测试填写' } })
    expect(form.getByRole('button', { name: '提交' })).toBeEnabled()
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '赛况通知' }))
    expect(within(screen.getByRole('dialog')).getByText('请留意材料更新。')).toBeInTheDocument()
  })
})
