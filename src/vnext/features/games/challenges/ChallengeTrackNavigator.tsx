import { ArrowUpRight, LayoutGrid } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { LineStamp } from '../../../shared/art/LineStamp'
import styles from './ChallengeCatalog.module.css'
import { categoryLabel } from './challengeCategories'
import { type ChallengeGroup, trackCode, trackOrder, trackTheme, trackTone } from './challengeTracks'

export function ChallengeTrackNavigator({ groups, completedIds, category, onCategoryChange }: {
  groups: ChallengeGroup[]
  completedIds: Set<number>
  category: string | null
  onCategoryChange: (category: string | null) => void
}) {
  const rail = useRef<HTMLDivElement>(null)
  const entries = groups.filter(group => group.challenges.length).map(group => ({
    code: trackCode(group.category),
    count: group.challenges.length,
    solved: group.challenges.filter(challenge => completedIds.has(challenge.id)).length,
  })).sort((a, b) => trackOrder(a.code) - trackOrder(b.code))
  const all = {
    code: null,
    count: entries.reduce((sum, entry) => sum + entry.count, 0),
    solved: entries.reduce((sum, entry) => sum + entry.solved, 0),
  }

  useEffect(() => {
    const list = rail.current
    const active = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!list || !active || list.scrollWidth <= list.clientWidth) return
    const item = active.getBoundingClientRect()
    const frame = list.getBoundingClientRect()
    if (item.left < frame.left) list.scrollLeft -= frame.left - item.left
    else if (item.right > frame.right) list.scrollLeft += item.right - frame.right
  }, [category, groups])

  return (
    <nav aria-label="学科方向" className={styles.navigator}>
      <h2 className={styles.heading}>学科方向</h2>
      <div className={styles.rail} ref={rail}>
        {[all, ...entries].map(({ code, count, solved }, index) => (
          <button
            aria-pressed={code === category}
            className={`${trackTheme} ${styles.track}`}
            data-all-tracks={code === null || undefined}
            data-track={trackTone(code)}
            key={code ?? 'all'}
            onClick={() => onCategoryChange(code)}
            type="button"
          >
            {code ? <LineStamp category={code} size="sm" /> : <span className={styles.allStamp}><LayoutGrid aria-hidden size={18} /></span>}
            <span className={styles.copy}>
              <span className={styles.name}><span className={styles.serial}>{String(index).padStart(2, '0')} · </span>
                {code ? categoryLabel(code) : '全部题目'}
              </span>
              <span className={styles.caption}>{code ? `${count} 道题 · 已解 ${solved}` : `已解 ${solved} / ${count}`}</span>
            </span>
            <ArrowUpRight aria-hidden size={15} className={styles.indicator} />
          </button>
        ))}
      </div>
    </nav>
  )
}
