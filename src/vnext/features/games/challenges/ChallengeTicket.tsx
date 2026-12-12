import { Paperclip, TerminalSquare } from 'lucide-react'
import type { ChallengeInfo } from '@Api'
import { FieldMark } from '../../../shared/art/FieldMarks'
import { LineStamp } from '../../../shared/art/LineStamp'
import styles from './ChallengeTicket.module.css'
import { categoryLabel } from './challengeCategories'
import { trackTheme, trackTone } from './challengeTracks'

export function ChallengeTicket({
  item,
  category,
  solved,
  features,
  onSelect,
}: {
  item: ChallengeInfo
  category: string
  solved: boolean
  features?: readonly string[]
  onSelect: (challenge: ChallengeInfo, button: HTMLButtonElement) => void
}) {
  const firstTeam = item.bloods?.[0]?.name
  const label = categoryLabel(category)
  const attachment = features?.includes('题目附件')
  const runtime = features?.includes('动态环境')
  const details = [
    label,
    `${item.score} 分`,
    solved && '本队已破译',
    firstTeam && `首解 ${firstTeam}`,
    !firstTeam && item.solved === 0 && '待破译',
    `${item.solved} 队破译`,
    attachment && '题目附件',
    runtime && '动态环境',
  ]
    .filter(Boolean)
    .join('，')

  return (
    <div
      className={`${trackTheme} ${styles.ticket}`}
      data-solved={solved || undefined}
      data-track={trackTone(category)}
    >
      <span aria-hidden className={styles.mast}>
        <LineStamp category={category} size="sm" />
        <span className={styles.subject}>{label}</span>
        {solved && <FieldMark kind="decoded" size={57} className={styles.impression} />}
        <span className={styles.score}>{item.score}</span>
      </span>
      <button
        aria-description={details}
        aria-haspopup="dialog"
        className={styles.identity}
        data-challenge-id={item.id}
        onClick={(event) => onSelect(item, event.currentTarget)}
        title={details}
        type="button"
      >
        <span className={styles.title}>{item.title || `题目 ${item.id}`}</span>
        {attachment && (
          <span aria-hidden className={styles.feature} title="题目附件">
            <Paperclip size={15} aria-hidden />
          </span>
        )}
        {runtime && (
          <span aria-hidden className={styles.feature} title="动态环境">
            <TerminalSquare size={15} aria-hidden />
          </span>
        )}
      </button>
      <span aria-hidden className={styles.footer}>
        {firstTeam ? (
          <span className={styles.first}>
            <FieldMark kind="first" size={14} />
            {firstTeam}
          </span>
        ) : (
          item.solved === 0 && (
            <span className={styles.first}>
              <FieldMark kind="sealed" size={14} />
              待破译
            </span>
          )
        )}
        <span className={styles.solves}>
          <FieldMark kind="flag" size={16} />
          {item.solved}
        </span>
      </span>
    </div>
  )
}
