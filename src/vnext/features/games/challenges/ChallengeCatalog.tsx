import { Check, ChevronDown, Circle } from 'lucide-react'
import { useState } from 'react'
import type { ChallengeInfo } from '@Api'
import { SearchInput, SurfaceCard, ToggleField } from '../../../shared'
import styles from './ChallengeCatalog.module.css'
import { categoryLabel } from './challengeCategories'

export interface ChallengeGroup {
  category: string
  challenges: ChallengeInfo[]
}

export function ChallengeCatalog({
  groups,
  selectedId,
  completedIds,
  query,
  hideSolved,
  onQueryChange,
  onHideSolvedChange,
  onSelect,
}: {
  groups: ChallengeGroup[]
  selectedId: number | null
  completedIds: Set<number>
  query: string
  hideSolved: boolean
  onQueryChange: (value: string) => void
  onHideSolvedChange: (value: boolean) => void
  onSelect: (challenge: ChallengeInfo) => void
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const keyword = query.trim().toLocaleLowerCase('zh-CN')
  const visible = groups
    .map(({ category, challenges }) => ({
      category,
      total: challenges.length,
      solved: challenges.filter(({ id }) => completedIds.has(id)).length,
      items: challenges.filter(
        ({ id, title }) => !(hideSolved && completedIds.has(id)) && title.toLocaleLowerCase('zh-CN').includes(keyword)
      ),
    }))
    .filter(({ items }) => items.length > 0)

  const toggle = (category: string) => {
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  return (
    <SurfaceCard as="div" padding="none" className={styles.catalog}>
      <div className={styles.controls}>
        <SearchInput label="搜索题目" onValueChange={onQueryChange} size="sm" value={query} />
        <ToggleField checked={hideSolved} label="隐藏已解题目" onChange={onHideSolvedChange} />
      </div>
      <div className={styles.groupList}>
        {visible.map((group) => {
          const open = Boolean(keyword) || !collapsed.has(group.category)
          return (
            <section key={group.category}>
              <button
                aria-expanded={open}
                className={styles.categoryRow}
                onClick={() => toggle(group.category)}
                type="button"
              >
                <ChevronDown aria-hidden size={14} className={styles.chevron} />
                <span>{categoryLabel(group.category)}</span>
                <span className={styles.progress} aria-label={`已解 ${group.solved}，共 ${group.total} 题`}>
                  {group.solved}/{group.total}
                </span>
              </button>
              {open &&
                group.items.map((challenge) => {
                  const solved = completedIds.has(challenge.id)
                  return (
                    <button
                      aria-current={challenge.id === selectedId ? 'true' : undefined}
                      className={styles.challengeRow}
                      aria-label={`${challenge.title}，${challenge.score} 分${solved ? '，已解' : ''}`}
                      key={challenge.id}
                      onClick={() => onSelect(challenge)}
                      type="button"
                    >
                      {solved ? (
                        <Check className={styles.check} aria-hidden size={14} />
                      ) : (
                        <Circle className={styles.circle} aria-hidden size={10} />
                      )}
                      <span className={styles.challengeName}>{challenge.title}</span>
                      <span className={styles.challengeScore}>{challenge.score}</span>
                    </button>
                  )
                })}
            </section>
          )
        })}
        {!visible.length && <p className={styles.empty}>没有符合条件的题目。</p>}
      </div>
    </SurfaceCard>
  )
}
