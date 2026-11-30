import { Pencil, Plus } from 'lucide-react'
import type { TrainingCourseModel } from '@Api'
import { HairlineItem, HairlineList } from '../../../shared/DataView'
import { ActionLink } from '../../../shared/Interaction'
import { SurfaceCard } from '../../../shared/Layout'
import { SectionHeader } from '../../../shared/Primitives'
import { orderedCourseChapters } from '../training'
import { ManagementNavigation, type ManagementTab } from './CourseNavigation'
import styles from './TrainingCoursePage.module.css'
import { CourseChallengesPanel } from './management/CourseChallengesPanel'
import { CourseEnvironmentPanel } from './management/CourseEnvironmentPanel'
import { CourseHomeworkPanel } from './management/CourseHomeworkPanel'
import { CourseStudentsPanel } from './management/CoursePeoplePanels'
import { CourseResourcesPanel } from './management/CourseResourcesPanel'
import { CourseTeachersPanel } from './management/CourseTeachersPanel'
import { CourseTheoryBankPanel } from './management/CourseTheoryBankPanel'

function CourseMaterials({ course, refresh }: { course: TrainingCourseModel; refresh: () => Promise<unknown> }) {
  const chapters = orderedCourseChapters(course)
  const base = `/training/courses/${course.id}`
  return (
    <div className={styles.materials}>
      <section>
        <SectionHeader
          title="章节编排"
          actions={
            <ActionLink to={base + '/chapters/new'} shape="pill" size="sm" icon={<Plus size={15} />}>
              添加章节
            </ActionLink>
          }
        />
        {chapters.length ? (
          <HairlineList aria-label="章节编排">
            {chapters.map((chapter, index) => (
              <HairlineItem
                key={chapter.id}
                leading={String(index + 1).padStart(2, '0')}
                title={chapter.title || `第 ${index + 1} 章`}
                trailing={<Pencil size={15} aria-hidden />}
                meta={!chapter.isPublished && '草稿'}
                to={base + '/chapters/' + chapter.id + '/edit'}
              />
            ))}
          </HairlineList>
        ) : (
          <p>还没有章节。</p>
        )}
      </section>
      <CourseResourcesPanel course={course} canOpenLearning={true} onCourseChanged={refresh} />
    </div>
  )
}

export function CourseManagement({
  course,
  active,
  tabs,
  onTab,
  refresh,
}: {
  course: TrainingCourseModel
  active: ManagementTab
  tabs: ManagementTab[]
  onTab: (tab: ManagementTab) => void
  refresh: () => Promise<unknown>
}) {
  return (
    <section aria-label="教学工作台">
      <ManagementNavigation tabs={tabs} active={active} select={onTab} />
      <SurfaceCard aria-label="当前管理面板">
        {active === 'materials' && <CourseMaterials course={course} refresh={refresh} />}
        {active === 'students' && <CourseStudentsPanel course={course} />}
        {active === 'teachers' && <CourseTeachersPanel course={course} onCourseChanged={refresh} />}
        {active === 'environments' && <CourseEnvironmentPanel course={course} />}
        {active === 'challenges' && <CourseChallengesPanel course={course} onCourseChanged={refresh} />}
        {active === 'theoryBank' && <CourseTheoryBankPanel course={course} />}
        {active === 'homework' && <CourseHomeworkPanel course={course} />}
      </SurfaceCard>
    </section>
  )
}
