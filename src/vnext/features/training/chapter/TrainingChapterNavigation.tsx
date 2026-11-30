import { Check, List } from 'lucide-react'
import { LayoutGroup, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { TrainingCourseProgressStatus, type TrainingCourseChapterModel } from '@Api'
import { ActionButton, VNextDrawer } from '../../../shared'
import styles from './TrainingChapterNavigation.module.css'
import { chapterDepth } from './trainingChapterDomain'

interface NavigationProps {
  courseId: number
  currentChapterId: number
  chapters: TrainingCourseChapterModel[]
}

function ChapterLinks({ courseId, currentChapterId, chapters, onSelect }: NavigationProps & { onSelect?: () => void }) {
  const group = useId()
  return (
    <LayoutGroup id={group}>
      <nav aria-label="课程章节">
        <ol className={styles.entries}>
          {chapters.map((item, index) => {
            const active = item.id === currentChapterId
            const completed =
              item.progressStatus === TrainingCourseProgressStatus.Completed || Boolean(item.completedAt)
            return (
              <li key={item.id}>
                <Link
                  className={styles.entry}
                  data-depth={chapterDepth(item, chapters)}
                  aria-current={active ? 'page' : undefined}
                  to={`/training/courses/${courseId}/chapters/${item.id}`}
                  state={{ focusChapterHeading: true }}
                  onClick={onSelect}
                >
                  {active && (
                    <motion.span
                      aria-hidden
                      className={styles.activePill}
                      layoutId="chapter-nav-active"
                      transition={{ type: 'spring', stiffness: 440, damping: 38 }}
                    />
                  )}
                  <span className={styles.ordinal}>{String(index + 1).padStart(2, '0')}</span>
                  <span>{item.title || `章节 ${index + 1}`}</span>
                  {completed && <Check className={styles.done} aria-label="已完成" role="img" size={15} />}
                </Link>
              </li>
            )
          })}
        </ol>
      </nav>
    </LayoutGroup>
  )
}

export function TrainingChapterNavigation({
  drawerOutline,
  ...props
}: NavigationProps & { drawerOutline: (onSelect: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)
  const dismiss = () => {
    setOpen(false)
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }))
  }
  useEffect(() => {
    if (!open) return
    const media = window.matchMedia('(min-width: 961px)')
    const closeOnDesktop = () => {
      if (media.matches) setOpen(false)
    }
    media.addEventListener('change', closeOnDesktop)
    return () => media.removeEventListener('change', closeOnDesktop)
  }, [open])

  return (
    <>
      <motion.div layoutScroll className={styles.rail}>
        <h2 className={styles.railTitle}>课程章节</h2>
        <ChapterLinks {...props} />
      </motion.div>
      <div className={styles.mobile}>
        <ActionButton
          shape="pill"
          size="sm"
          icon={<List size={16} aria-hidden />}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(event) => {
            opener.current = event.currentTarget
            setOpen(true)
          }}
        >
          章节目录
        </ActionButton>
      </div>
      {open && (
        <VNextDrawer open title="章节目录" onClose={dismiss} side="left" size="narrow">
          <ChapterLinks {...props} onSelect={() => setOpen(false)} />
          {drawerOutline(() => setOpen(false))}
        </VNextDrawer>
      )}
    </>
  )
}
