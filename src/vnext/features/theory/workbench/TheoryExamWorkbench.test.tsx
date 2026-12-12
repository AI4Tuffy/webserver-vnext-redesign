import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TheoryAnswerSheetStatus, TheoryQuestionType, TrainingCourseChapterTheoryPlayerPaperModel } from '@Api'
import { TheoryExamWorkbench } from './TheoryExamWorkbench'

function submittedPaper(
  overrides: Partial<TrainingCourseChapterTheoryPlayerPaperModel> = {}
): TrainingCourseChapterTheoryPlayerPaperModel {
  return {
    paperId: 6,
    title: 'Linux 课后测试',
    totalScore: 9,
    status: TheoryAnswerSheetStatus.Submitted,
    score: 3,
    submittedAt: Date.now(),
    updatedAt: Date.now(),
    showCorrectAnswerAfterSubmit: true,
    questions: [
      {
        id: 11,
        type: TheoryQuestionType.SingleChoice,
        title: '正确题',
        options: ['A', 'B'],
        score: 3,
        order: 1,
        answerIndexes: [1],
      },
      {
        id: 12,
        type: TheoryQuestionType.SingleChoice,
        title: '错误题',
        options: ['A', 'B'],
        score: 3,
        order: 2,
        answerIndexes: [1],
      },
      {
        id: 13,
        type: TheoryQuestionType.SingleChoice,
        title: '未答题',
        options: ['A', 'B'],
        score: 3,
        order: 3,
        answerIndexes: [0],
      },
    ],
    answers: [
      { paperQuestionId: 11, selectedIndexes: [1] },
      { paperQuestionId: 12, selectedIndexes: [0] },
      { paperQuestionId: 13, selectedIndexes: [] },
    ],
    ...overrides,
  }
}

const actions = {
  saveDraft: vi.fn(),
  submit: vi.fn(),
}

describe('TheoryExamWorkbench review mode', () => {
  it('shows the review summary and navigates directly through wrong questions', async () => {
    render(
      <TheoryExamWorkbench
        initialPaper={submittedPaper()}
        revealCorrectAnswers
        saveDraft={actions.saveDraft}
        submit={actions.submit}
      />
    )

    expect(screen.getByRole('heading', { name: '答卷复盘' })).toBeInTheDocument()
    expect(screen.getByText('正确题')).toBeInTheDocument()
    expect(screen.getByText('回答正确')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '仅看错题 (2)' }))

    await waitFor(() => expect(screen.getByText('错误题')).toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('heading', { name: '错误题' })).toHaveFocus())
    expect(screen.getByText('回答错误')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'AA' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'BB' })).not.toBeChecked()
    expect(screen.queryByText('我的答案')).not.toBeInTheDocument()
    expect(screen.queryByText('正确答案')).not.toBeInTheDocument()
  })

  it('does not fabricate a review for a historical sheet without answer rows', () => {
    render(
      <TheoryExamWorkbench
        initialPaper={submittedPaper({ answers: [] })}
        revealCorrectAnswers
        saveDraft={actions.saveDraft}
        submit={actions.submit}
      />
    )

    expect(screen.getByText(/这份答卷只保留了总成绩/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '答卷复盘' })).not.toBeInTheDocument()
  })
})

describe('理论作答与复盘交互', () => {
  it('培训页已有分数时保留复盘，减少重复成绩和进度', () => {
    render(<TheoryExamWorkbench initialPaper={submittedPaper()} revealCorrectAnswers scoreInParent {...actions} />)
    expect(screen.getByRole('group', { name: '复盘题目范围' })).toBeVisible()
    expect(screen.queryByText('试卷满分')).toBeNull()
    expect(screen.queryByText('得分')).toBeNull()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByRole('button', { name: '最终提交' })).toBeNull()
  })

  it('未授权公布答案时不出现对错标记、复盘统计或筛选', () => {
    render(<TheoryExamWorkbench initialPaper={submittedPaper()} {...actions} />)
    expect(screen.queryByRole('group', { name: '复盘题目范围' })).toBeNull()
    expect(screen.getByText('试卷满分')).toBeVisible()
    expect(screen.getByText('得分')).toBeVisible()
    for (const option of screen.getAllByRole('radio')) {
      expect(option).toBeDisabled()
      expect(option).not.toHaveAttribute('aria-description')
    }
  })

  it('题号索引可用方向键和首尾键定位，确认后聚焦题干', async () => {
    render(<TheoryExamWorkbench initialPaper={submittedPaper()} revealCorrectAnswers {...actions} />)
    const first = screen.getByRole('button', { name: /^1\s*单选$/ })
    const second = screen.getByRole('button', { name: /^2\s*单选$/ })
    const last = screen.getByRole('button', { name: /^3\s*单选$/ })
    expect(first).toHaveAccessibleDescription('回答正确')
    expect(second).toHaveAccessibleDescription('回答错误')
    expect(last).toHaveAccessibleDescription('未作答')
    first.focus()
    fireEvent.keyDown(first, { key: 'End' })
    expect(last).toHaveFocus()
    fireEvent.keyDown(last, { key: 'Home' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(second).toHaveFocus()
    expect(first).toHaveAttribute('aria-current', 'step')
    fireEvent.click(second)
    await waitFor(() => expect(screen.getByRole('heading', { name: '错误题' })).toHaveFocus())
    expect(second).toHaveAttribute('aria-current', 'step')
    expect(actions.submit).not.toHaveBeenCalled()
  })

  it('最终提交失败在当前对话框内提示，关闭后仍可检查', async () => {
    const paper = submittedPaper({ status: TheoryAnswerSheetStatus.Draft, submittedAt: undefined, answers: [] })
    const submit = vi.fn().mockRejectedValue(new Error('答卷未能提交'))
    render(<TheoryExamWorkbench initialPaper={paper} submit={submit} saveDraft={actions.saveDraft} />)
    fireEvent.click(screen.getByRole('button', { name: '最终提交' }))
    const dialog = screen.getByRole('dialog', { name: '确认提交答卷' })
    fireEvent.click(screen.getByRole('button', { name: '确认最终提交' }))
    const alert = await screen.findByRole('alert')
    expect(dialog).toContainElement(alert)
    expect(alert).toHaveTextContent('答卷未能提交')
    expect(submit).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: '继续检查' }))
    expect(screen.getByRole('radio', { name: 'AA' })).toBeEnabled()
  })
})
