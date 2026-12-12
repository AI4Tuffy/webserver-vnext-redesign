import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExerciseDetailDto } from './api/practiceApi'
import { PracticeChallengePage } from './PracticeChallengePage'

const api = vi.hoisted(() => ({ detail: vi.fn(), submit: vi.fn(), refresh: vi.fn() }))
vi.mock('./api/practiceApi', () => ({ useExerciseDetail: api.detail, submitFlag: api.submit }))
vi.mock('../../shared/useVNextPageTitle', () => ({ useVNextPageTitle: vi.fn() }))

const sample: ExerciseDetailDto = {
  id: 1, title: '档案校对', category: 'Misc', difficulty: 'Trivial', type: 'StaticAttachment',
  credit: false, tags: ['手稿', ' training:42 ', '手稿'], content: '阅读档案。', hints: ['先**核对索引**。'],
  attempts: 0, limit: null, solved: false, solvedFlagIds: [], queue: null,
  flags: [
    { id: 10, orderIndex: 0, description: null, customName: '索引', answerType: 'Text', attachmentUrl: 'invalid:document', attachmentFileSize: null },
    { id: 11, orderIndex: 1, description: null, customName: '附页', answerType: 'Text', attachmentUrl: '/files/sheet.pdf', attachmentFileSize: 1024 },
  ],
  context: {
    closeTime: null, instanceEntry: null, instanceEntryStatus: null, instanceEntryReadyAt: null,
    instanceEntryError: null, url: '/files/index.zip', fileSize: 2048,
  },
}

function renderChallenge() {
  return render(
    <MemoryRouter initialEntries={['/practice/challenge/1']}>
      <Link to="/practice/challenge/2">第二题</Link>
      <Routes><Route path="/practice/challenge/:id" element={<PracticeChallengePage />} /></Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  api.detail.mockImplementation((id: number) => ({ data: { ...sample, id }, mutate: api.refresh }))
})

describe('practice reading workspace', () => {
  it('renders solved metadata, Markdown hints, and safe exercise and step attachments', () => {
    api.detail.mockReturnValue({ data: { ...sample, solved: true }, mutate: api.refresh })
    renderChallenge()
    expect(screen.getByText('已完成')).toBeVisible()
    expect(screen.getByText('入门')).toBeVisible()
    expect(screen.getByText('#手稿')).toBeVisible()
    expect(screen.queryByText(/training:42/)).toBeNull()
    expect(screen.getByText('核对索引').tagName).toBe('STRONG')
    expect(screen.getByRole('link', { name: /题目附件.*2 KB/ })).toHaveAttribute('href', '/files/index.zip')
    expect(screen.getByRole('link', { name: /附页.*1 KB/ })).toHaveAttribute('href', '/files/sheet.pdf')
    expect(screen.queryByRole('link', { name: /索引/ })).toBeNull()
  })

  it('sends the chosen unsolved step and clears the previous exercise draft when navigating', async () => {
    api.submit.mockResolvedValue({ status: 'WrongAnswer', flagId: 11 })
    renderChallenge()
    fireEvent.click(screen.getByRole('button', { name: '附页' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '草稿' } })
    fireEvent.click(screen.getByRole('button', { name: '提交' }))
    await waitFor(() => expect(api.submit).toHaveBeenCalledWith(1, '草稿', 11))
    expect(await screen.findByText('答案错误，请重试')).toBeVisible()
    fireEvent.click(screen.getByRole('link', { name: '第二题' }))
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(screen.queryByText('答案错误，请重试')).toBeNull()
  })
})
