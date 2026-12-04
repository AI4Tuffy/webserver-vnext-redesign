import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChallengeDesk, ChallengeReceipt } from './ChallengeDesk'

describe('赛题卷宗的阅读顺序', () => {
  it('将有文件名和大小的下载入口放在题干之后，接着展示运行工位、提示和回执', () => {
    render(
      <ChallengeDesk
        challenge={{
          score: 250,
          content: '## 阅读题干',
          context: { url: '/files/notes%20one.txt', fileSize: 2048 },
          hints: ['核对页码。', '查看末页。'],
        }}
        instance={<section aria-label="实验工位" />}
      >
        <ChallengeReceipt points={220} />
      </ChallengeDesk>
    )

    const attachment = screen.getByRole('link', { name: '下载附件 · notes one.txt (2 KB)' })
    expect(attachment).toHaveAttribute('href', '/files/notes%20one.txt')
    expect(attachment).toHaveAttribute('download')
    const sections = [
      screen.getByText('250 PTS'), screen.getByRole('heading', { name: '阅读题干' }), attachment,
      screen.getByRole('region', { name: '实验工位' }), screen.getByRole('heading', { name: '提示 1' }),
      screen.getByRole('heading', { name: '提示 2' }), screen.getByRole('status'),
    ]
    sections.slice(1).forEach((section, index) => {
      expect(sections[index].compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })
    expect(screen.getByRole('status')).toHaveTextContent('本队已攻克此题 · +220 分已计入总分')
  })

  it('省略不可下载的附件和未知的实得分', () => {
    render(
      <ChallengeDesk challenge={{ context: { url: 'data:text/plain,example' } }} instance={null}>
        <ChallengeReceipt />
      </ChallengeDesk>
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent(/^本队已攻克此题$/)
  })
})
