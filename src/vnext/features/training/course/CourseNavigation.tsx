import { BookOpen, Settings2 } from 'lucide-react'
import { SegmentedControl, segmentedItemClassName } from '../../../shared/SegmentedControl'
import styles from './CourseNavigation.module.css'

const labels = {
  about: '课程介绍',
  chapters: '章节大纲',
  resources: '课程资源',
  practice: '课后练习',
  progress: '学习状态',
  students: '学员管理',
  teachers: '授课教师',
  environments: '环境模板',
  challenges: '题目管理',
  theoryBank: '理论题库',
  homework: '测验配置',
}

export type CourseTab = keyof typeof labels
const learningTabs: CourseTab[] = ['about', 'chapters', 'resources', 'practice', 'progress']

export function CourseNavigation({
  available,
  active,
  select,
}: {
  available: CourseTab[]
  active: CourseTab
  select: (tab: CourseTab) => void
}) {
  const learning = available.filter((tab) => learningTabs.includes(tab))
  const teaching = available.filter((tab) => !learningTabs.includes(tab))
  const managing = teaching.includes(active)
  const visible = managing ? teaching : learning
  return (
    <div className={styles.navigation}>
      {teaching.length > 0 && (
        <SegmentedControl aria-label="课程工作区" role="group" activeKey={managing} size="sm">
          <button
            type="button"
            className={segmentedItemClassName}
            aria-pressed={!managing}
            onClick={() => {
              if (managing) select('about')
            }}
          >
            <BookOpen size={16} aria-hidden />
            课程学习
          </button>
          <button
            type="button"
            className={segmentedItemClassName}
            aria-pressed={managing}
            onClick={() => {
              if (!managing) select(teaching[0])
            }}
          >
            <Settings2 size={16} aria-hidden />
            教学管理
          </button>
        </SegmentedControl>
      )}
      <nav aria-label={managing ? '教学管理' : '课程内容'} className={styles.links}>
        {visible.map((tab) => (
          <button
            aria-current={active === tab ? 'page' : undefined}
            className={styles.link}
            key={tab}
            onClick={() => select(tab)}
            type="button"
          >
            {labels[tab]}
          </button>
        ))}
      </nav>
    </div>
  )
}
