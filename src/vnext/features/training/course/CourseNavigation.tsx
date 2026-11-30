import { BookOpen, Settings2 } from 'lucide-react'
import type { TrainingCourseModel } from '@Api'
import { SegmentedControl, segmentedItemClassName } from '../../../shared/SegmentedControl'
import styles from './CourseNavigation.module.css'

const labels = {
  materials: '教材编排',
  students: '学员审核',
  teachers: '授课教师',
  environments: '环境模板',
  challenges: '实操题目',
  theoryBank: '理论题库',
  homework: '作业与测验',
}

export type ManagementTab = keyof typeof labels

export function courseManagementTabs(course: TrainingCourseModel): ManagementTab[] {
  const tabs: ManagementTab[] = []
  if (course.canManageEnrollments) tabs.push('students')
  if (course.canEdit) tabs.push('materials', 'teachers', 'environments', 'challenges', 'theoryBank', 'homework')
  return tabs
}

export function CourseModeSwitch({ managing, onChange }: { managing: boolean; onChange: (managing: boolean) => void }) {
  return (
    <SegmentedControl aria-label="课程视图" role="group" size="sm" activeKey={managing}>
      <button
        className={segmentedItemClassName}
        type="button"
        aria-pressed={!managing}
        onClick={() => {
          if (managing) onChange(false)
        }}
      >
        <BookOpen aria-hidden size={15} /> 教材视图
      </button>
      <button
        className={segmentedItemClassName}
        type="button"
        aria-pressed={managing}
        onClick={() => {
          if (!managing) onChange(true)
        }}
      >
        <Settings2 aria-hidden size={15} /> 课程管理
      </button>
    </SegmentedControl>
  )
}

export function ManagementNavigation({
  tabs,
  active,
  select,
}: {
  tabs: ManagementTab[]
  active: ManagementTab
  select: (tab: ManagementTab) => void
}) {
  return (
    <nav className={styles.links} aria-label="课程管理">
      {tabs.map((tab) => (
        <button
          key={tab}
          className={styles.link}
          aria-current={tab === active ? 'page' : undefined}
          type="button"
          onClick={() => select(tab)}
        >
          {labels[tab]}
        </button>
      ))}
    </nav>
  )
}
