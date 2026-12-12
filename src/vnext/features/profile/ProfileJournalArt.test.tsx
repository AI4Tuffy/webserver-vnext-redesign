import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProfileJournalArt } from './ProfileJournalArt'

describe('ProfileJournalArt', () => {
  it('renders a personal bookplate as one labelled 16:10 image with unique pattern ids', () => {
    const { container } = render(
      <>
        <ProfileJournalArt name="墨" />
        <ProfileJournalArt name="墨" />
      </>
    )

    const [art] = screen.getAllByRole('img', { name: /个人档案藏书票/ })
    expect(art).toHaveAttribute('viewBox', '0 0 640 400')
    const ids = [...container.querySelectorAll('pattern')].map((pattern) => pattern.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
