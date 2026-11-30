import { LayoutGroup, motion } from 'motion/react'
import { useId } from 'react'
import { Link, useLocation } from 'react-router'
import type { MarkdownOutlineItem } from '../../../shared/MarkdownContent'
import styles from './TrainingChapterOutline.module.css'

export function TrainingChapterOutline({
  sections,
  active,
  onSelect,
}: {
  sections: MarkdownOutlineItem[]
  active?: string
  onSelect?: () => void
}) {
  const group = useId()
  const { pathname, search } = useLocation()
  if (!sections.length) return null
  return (
    <LayoutGroup id={group}>
      <nav className={styles.outline} aria-label="本章小节">
        <h2 className={styles.title}>本章小节</h2>
        <ol className={styles.items}>
          {sections.map(({ id, level, label }) => (
            <li key={id}>
              <Link
                className={styles.link}
                data-level={level}
                aria-current={id === active ? 'location' : undefined}
                to={{ pathname, search, hash: '#' + encodeURIComponent(id) }}
                preventScrollReset
                onClick={onSelect}
              >
                {id === active && (
                  <motion.span
                    layoutId="chapter-toc-active"
                    className={styles.marker}
                    aria-hidden
                    transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                  />
                )}
                {label}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </LayoutGroup>
  )
}
