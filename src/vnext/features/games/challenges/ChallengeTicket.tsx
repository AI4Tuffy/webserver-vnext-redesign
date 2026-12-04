import { ArrowUpRight, Check } from 'lucide-react'
import { useId } from 'react'
import type { ChallengeInfo } from '@Api'
import styles from './ChallengeTicket.module.css'
import { trackCode, trackDescription, trackTheme, trackTone } from './challengeTracks'

export function ChallengeTicket({ item, category, solved, features, onSelect }: {
  item: ChallengeInfo
  category: string
  solved: boolean
  features?: string[]
  onSelect: (challenge: ChallengeInfo, button: HTMLButtonElement) => void
}) {
  const id = useId()
  const firstTeam = item.bloods?.[0]?.name
  const traits = item.totalFlags > 1 ? [`${item.totalFlags} 个 Flag`, ...(features ?? [])] : features
  const feature = traits?.length ? traits.join(' · ') : trackDescription(category)
  return (
    <li>
      <button
        aria-describedby={`${id}-points ${id}-meta ${id}-feature ${id}-solves`}
        aria-haspopup="dialog"
        aria-labelledby={`${id}-title`}
        className={`${trackTheme} ${styles.ticket}`}
        data-challenge-id={item.id}
        data-solved={solved || undefined}
        data-track={trackTone(category)}
        onClick={(event) => onSelect(item, event.currentTarget)}
        type="button"
      >
        <span className={styles.points} id={`${id}-points`}>
          <span className={styles.score}>{item.score}</span><span className={styles.unit} lang="en">POINTS</span>
        </span>
        <span className={styles.identity}>
          <span className={styles.meta} id={`${id}-meta`}>
            <span className={styles.plate}>{trackCode(category).toUpperCase()}</span>
            {solved ? (
              <span className={styles.completed}><Check aria-hidden size={13} />已攻克</span>
            ) : firstTeam ? (
              <span className={styles.first}>一血 {firstTeam}</span>
            ) : item.solved === 0 ? <span>等待首解</span> : null}
          </span>
          <span className={styles.title} id={`${id}-title`}>{item.title}</span>
          <span className={styles.feature} id={`${id}-feature`}>{feature}</span>
          <ArrowUpRight aria-hidden size={18} className={styles.arrow} />
        </span>
        <span className={styles.stub} id={`${id}-solves`}>
          <span className={styles.tally}>{item.solved}</span><span className={styles.unit}>解出队伍</span>
        </span>
      </button>
    </li>
  )
}
