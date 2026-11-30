import { isAxiosError } from 'axios'
import { BookOpen, Pencil, Plus, Send } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import {
  TrainingCourseChapterModel,
  TrainingCourseEnrollmentStatus,
  TrainingCourseProgressStatus,
  TrainingCourseStatus,
} from '@Api'
import { HairlineItem, HairlineList } from '../../../shared/DataView'
import { TextAreaField } from '../../../shared/FormControls'
import { ActionButton, ActionLink, InlineFeedback, VNextDialog } from '../../../shared/Interaction'
import { PageShell, SurfaceCard } from '../../../shared/Layout'
import { MarkdownContent } from '../../../shared/MarkdownContent'
import { DataState, PageHeader, PosterImage, SectionHeader, StatusPill } from '../../../shared/Primitives'
import { SpecStrip, SpecItem, ResourceMeter } from '../../../shared/SpecStrip'
import { errorMessage } from '../../../shared/errors'
import { useVNextPageTitle } from '../../../shared/useVNextPageTitle'
import { trainingLearnerApi, useTrainingCourseDetail } from '../api/trainingLearnerApi'
import { courseProgress, courseStatusLabel, courseStatusTone, formatTrainingDate } from '../training'
import { CourseNavigation, type CourseTab } from './CourseNavigation'
import { CoursePractice } from './CoursePractice'
import styles from './TrainingCoursePage.module.css'
import { CourseChallengesPanel } from './management/CourseChallengesPanel'
import { CourseEnvironmentPanel } from './management/CourseEnvironmentPanel'
import { CourseHomeworkPanel } from './management/CourseHomeworkPanel'
import { CourseStudentsPanel } from './management/CoursePeoplePanels'
import { CourseResourcesPanel } from './management/CourseResourcesPanel'
import { CourseTeachersPanel } from './management/CourseTeachersPanel'
import { CourseTheoryBankPanel } from './management/CourseTheoryBankPanel'

function chapterState(chapter: TrainingCourseChapterModel) {
  if (chapter.progressStatus === TrainingCourseProgressStatus.Completed)
    return { label: '已完成', tone: 'success' as const }
  if (chapter.progressStatus === TrainingCourseProgressStatus.Learning)
    return { label: '学习中', tone: 'info' as const }
  return { label: '未开始', tone: 'neutral' as const }
}

export function TrainingCoursePage() {
  const { courseId } = useParams()
  return <CourseWorkspace key={courseId} id={Number(courseId)} />
}

function CourseWorkspace({ id }: { id: number }) {
  const validId = Number.isInteger(id) && id > 0
  const [searchParams, setSearchParams] = useSearchParams()
  const courseRequest = useTrainingCourseDetail(id, validId)
  const course = courseRequest.data
  useVNextPageTitle(course?.title || '课程详情')
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [applyReason, setApplyReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; message: string } | null>(null)

  const canOpenLearning = Boolean(course?.canLearn || course?.canEdit)
  const availableTabs = useMemo<CourseTab[]>(() => {
    const tabs: CourseTab[] = canOpenLearning
      ? ['about', 'chapters', 'resources', 'practice', 'progress']
      : ['about', 'resources']
    if (course?.canManageEnrollments) tabs.push('students')
    if (course?.canEdit) tabs.push('teachers', 'environments', 'challenges', 'theoryBank', 'homework')
    return tabs
  }, [canOpenLearning, course?.canEdit, course?.canManageEnrollments])
  const rawTab = searchParams.get('tab') as CourseTab | null
  const activeTab = rawTab && availableTabs.includes(rawTab) ? rawTab : 'about'

  useEffect(() => {
    if (!course || !rawTab || availableTabs.includes(rawTab)) return
    const next = new URLSearchParams(searchParams)
    next.delete('tab')
    setSearchParams(next, { replace: true })
  }, [availableTabs, course, rawTab, searchParams, setSearchParams])

  const chapters = useMemo(
    () =>
      [...(course?.chapters ?? [])]
        .filter((chapter) => chapter.id !== undefined && (course?.canEdit || chapter.isPublished))
        .sort((left, right) => (left.order ?? 0) - (right.order ?? 0)),
    [course]
  )
  const resources = useMemo(
    () =>
      [...(course?.resources ?? [])]
        .filter((resource) => resource.isVisible !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [course?.resources]
  )
  const progress = course ? courseProgress(course) : { completed: 0, total: 0, percent: 0 }
  const firstChapter =
    chapters.find((chapter) => chapter.progressStatus === TrainingCourseProgressStatus.Learning) ??
    chapters.find((chapter) => chapter.progressStatus !== TrainingCourseProgressStatus.Completed) ??
    chapters[0]

  const setTab = (tab: CourseTab) => {
    const next = new URLSearchParams(searchParams)
    if (tab === 'about') next.delete('tab')
    else next.set('tab', tab)
    setSearchParams(next, { replace: true })
  }

  const enroll = async () => {
    if (!course || submitting) return
    setSubmitting(true)
    setFeedback(null)
    try {
      await trainingLearnerApi.enroll(id, applyReason.trim())
      await courseRequest.mutate()
      setEnrollOpen(false)
      setApplyReason('')
      setFeedback({ tone: 'success', message: '报名申请已提交，课程状态已更新。' })
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '报名申请提交失败。') })
    } finally {
      setSubmitting(false)
    }
  }

  const cancelEnrollment = async () => {
    if (!course || submitting) return
    setSubmitting(true)
    setFeedback(null)
    try {
      await trainingLearnerApi.cancelEnrollment(id)
      await courseRequest.mutate()
      setFeedback({ tone: 'success', message: '报名申请已撤回。' })
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '撤回报名申请失败。') })
    } finally {
      setSubmitting(false)
    }
  }

  if (!validId) return <DataState description="课程编号不是有效数字。" title="课程参数错误" />
  if (!course && !courseRequest.error) return <DataState loading title="课程加载中" />
  if (!course && isAxiosError(courseRequest.error) && courseRequest.error.response?.status === 401) {
    const query = searchParams.toString()
    const returnUrl = `/training/courses/${id}${query ? `?${query}` : ''}`
    return (
      <PageShell>
        <SurfaceCard>
          <PageHeader
            title="登录查看课程"
            description="使用平台账户登录，即可继续访问这门课程。"
            border={false}
            actions={
              <ActionLink shape="pill" to={`/account/login?returnUrl=${encodeURIComponent(returnUrl)}`}>
                登录平台
              </ActionLink>
            }
          />
        </SurfaceCard>
      </PageShell>
    )
  }
  if (!course) return <DataState description="课程不存在，或当前账户没有查看权限。" title="无法打开课程" />

  const teachers = course.teachers?.filter((teacher) => teacher.realName?.trim() || teacher.userName?.trim()) ?? []
  const enrollmentAction = (() => {
    if (course.canEdit || course.enrollmentStatus === TrainingCourseEnrollmentStatus.Approved || course.canLearn) {
      return firstChapter ? (
        <ActionLink
          icon={<BookOpen size={17} />}
          shape="pill"
          tone="primary"
          to={`/training/courses/${id}/chapters/${firstChapter.id}`}
        >
          {progress.percent > 0 ? '继续学习' : '开始学习'}
        </ActionLink>
      ) : null
    }
    if (course.enrollmentStatus === TrainingCourseEnrollmentStatus.Pending) {
      return (
        <ActionButton shape="pill" disabled={submitting} onClick={() => cancelEnrollment()} type="button">
          {submitting ? '正在撤回' : '撤回申请'}
        </ActionButton>
      )
    }
    return (
      <ActionButton
        shape="pill"
        icon={<Send size={17} />}
        onClick={() => setEnrollOpen(true)}
        tone="primary"
        type="button"
      >
        {course.enrollmentStatus === TrainingCourseEnrollmentStatus.Rejected ? '重新申请' : '申请报名'}
      </ActionButton>
    )
  })()

  return (
    <PageShell className={styles.page}>
      <PageHeader
        title={course.title || `课程 ${id}`}
        description={course.summary}
        illustration={
          <PosterImage
            key={course.coverUrl}
            alt={`${course.title || '课程'}封面`}
            seed={id}
            src={course.coverUrl}
            tone="blue"
          />
        }
        actions={
          <>
            {enrollmentAction}
            {course.canEdit && (
              <ActionLink shape="pill" icon={<Pencil size={16} />} to={`/training/courses/${id}/edit`}>
                编辑课程
              </ActionLink>
            )}
          </>
        }
      />
      <div className={styles.ribbon}>
        <div className={styles.badges}>
          <StatusPill tone={courseStatusTone(course)}>{courseStatusLabel(course)}</StatusPill>
          <StatusPill tone={course.status === TrainingCourseStatus.Draft ? 'warning' : 'neutral'}>
            {course.status === TrainingCourseStatus.Published
              ? '已发布'
              : course.status === TrainingCourseStatus.Archived
                ? '已归档'
                : '草稿'}
          </StatusPill>
          {course.tags?.map((tag) => (
            <StatusPill key={tag}>{tag}</StatusPill>
          ))}
        </div>
        {teachers.length > 0 && (
          <span className={styles.byline}>
            任课教师 ·{' '}
            {teachers.map((teacher, index) => (
              <span key={teacher.teacherId || index}>
                {index > 0 && '、'}
                {teacher.teacherId ? (
                  <Link className={styles.textLink} to={`/users/${teacher.teacherId}`}>
                    {teacher.realName || teacher.userName}
                  </Link>
                ) : (
                  teacher.realName || teacher.userName
                )}
              </span>
            ))}
          </span>
        )}
        {canOpenLearning && progress.total > 0 && (
          <div className={styles.progress}>
            <ResourceMeter
              tone="ink"
              label="我的学习进度"
              value={progress.completed}
              max={progress.total}
              detail={`${progress.percent}%`}
            />
          </div>
        )}
      </div>
      {feedback ? <InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback> : null}
      {course.enrollmentStatus === TrainingCourseEnrollmentStatus.Rejected ? (
        <InlineFeedback tone="danger">上次报名未通过，可以修改申请理由后重新提交。</InlineFeedback>
      ) : null}
      {!canOpenLearning ? (
        <InlineFeedback>当前只能查看课程介绍和资源摘要。报名审核通过后将开放章节与学习状态。</InlineFeedback>
      ) : null}

      <CourseNavigation available={availableTabs} active={activeTab} select={setTab} />
      <div className={styles.tabContent}>
        {activeTab !== 'about' && (
          <SurfaceCard className={styles.panel}>
            {activeTab === 'practice' && <CoursePractice courseId={id} chapters={chapters} />}
            {activeTab === 'chapters' && (
              <section>
                <SectionHeader
                  title="课程章节"
                  actions={
                    <>
                      <StatusPill>
                        已完成 {progress.completed} / {progress.total}
                      </StatusPill>
                      {course.canEdit && (
                        <ActionLink shape="pill" icon={<Plus size={16} />} to={`/training/courses/${id}/chapters/new`}>
                          添加章节
                        </ActionLink>
                      )}
                    </>
                  }
                />
                {chapters.length ? (
                  <HairlineList aria-label="章节大纲">
                    {chapters.map((chapter, index) => {
                      const state = chapterState(chapter)
                      const path = `/training/courses/${id}/chapters/${chapter.id}`
                      return (
                        <HairlineItem
                          key={chapter.id}
                          leading={String(index + 1).padStart(2, '0')}
                          title={
                            <Link className={styles.textLink} to={path}>
                              {chapter.title || `章节 ${index + 1}`}
                            </Link>
                          }
                          summary={chapter.summary}
                          meta={
                            <>
                              {(chapter.challenges?.length ?? 0) > 0 && <span>实验 {chapter.challenges?.length}</span>}
                              {chapter.theoryPaper?.isPublished && <span>课后测试</span>}
                              <StatusPill tone={state.tone}>{state.label}</StatusPill>
                            </>
                          }
                          trailing={
                            course.canEdit ? (
                              <ActionLink
                                size="sm"
                                aria-label={`编辑章节 ${chapter.title || index + 1}`}
                                to={`${path}/edit`}
                                icon={<Pencil size={15} />}
                              >
                                编辑
                              </ActionLink>
                            ) : (
                              <ActionLink size="sm" to={path}>
                                进入
                              </ActionLink>
                            )
                          }
                        />
                      )
                    })}
                  </HairlineList>
                ) : (
                  <DataState description="课程教师尚未发布章节。" title="暂无课程章节" />
                )}
              </section>
            )}
            {activeTab === 'resources' ? (
              <CourseResourcesPanel
                canOpenLearning={canOpenLearning}
                course={course}
                onCourseChanged={() => courseRequest.mutate()}
              />
            ) : null}

            {activeTab === 'progress' ? (
              <section>
                <SectionHeader
                  title="学习状态"
                  description={
                    course.lastStudiedAt ? `最近学习 · ${formatTrainingDate(course.lastStudiedAt)}` : undefined
                  }
                />
                <SpecStrip>
                  <SpecItem label="课程进度" value={`${progress.percent}%`} />
                  <SpecItem label="完成章节" value={progress.completed} />
                </SpecStrip>
                <HairlineList aria-label="章节进度">
                  {chapters.map((chapter, index) => {
                    const state = chapterState(chapter)
                    const percent =
                      chapter.readPercent ??
                      (chapter.progressStatus === TrainingCourseProgressStatus.Completed ? 100 : 0)
                    return (
                      <HairlineItem
                        key={chapter.id}
                        title={
                          <ResourceMeter
                            tone="ink"
                            label={chapter.title || `章节 ${index + 1}`}
                            value={percent}
                            max={100}
                            detail={`${percent}%`}
                          />
                        }
                        trailing={<StatusPill tone={state.tone}>{state.label}</StatusPill>}
                      />
                    )
                  })}
                </HairlineList>
              </section>
            ) : null}

            {activeTab === 'students' ? <CourseStudentsPanel course={course} /> : null}

            {activeTab === 'teachers' ? (
              <CourseTeachersPanel course={course} onCourseChanged={() => courseRequest.mutate()} />
            ) : null}

            {activeTab === 'environments' ? <CourseEnvironmentPanel course={course} /> : null}

            {activeTab === 'challenges' ? (
              <CourseChallengesPanel course={course} onCourseChanged={() => courseRequest.mutate()} />
            ) : null}

            {activeTab === 'theoryBank' ? <CourseTheoryBankPanel course={course} /> : null}

            {activeTab === 'homework' ? <CourseHomeworkPanel course={course} /> : null}
          </SurfaceCard>
        )}
        {activeTab === 'about' && (
          <div className={styles.about}>
            <SurfaceCard as="article" className={styles.reading}>
              <SectionHeader title="课程介绍" />
              <MarkdownContent source={course.description || course.summary || '课程介绍尚未填写。'} />
            </SurfaceCard>
            <SurfaceCard as="aside" aria-label="课程构成">
              <SectionHeader title="课程构成" />
              <SpecStrip className={styles.figures}>
                <SpecItem label="章节" value={course.chapterCount ?? chapters.length} />
                {course.enrollmentCount != null && <SpecItem label="学员" value={course.enrollmentCount} />}
                {canOpenLearning && (
                  <>
                    <SpecItem label="实验" value={course.challenges?.length ?? 0} />
                    <SpecItem label="理论练习" value={chapters.filter((ch) => ch.theoryPaper?.isPublished).length} />
                  </>
                )}
                <SpecItem label="资源" value={course.resourceCount ?? resources.length} />
              </SpecStrip>
            </SurfaceCard>
          </div>
        )}
      </div>

      <VNextDialog
        description={
          course.enrollmentStatus === TrainingCourseEnrollmentStatus.Rejected
            ? '修改申请理由后重新提交，教师将再次审核。'
            : '提交后可在课程页查看审核状态，审核通过前只能查看课程简介和资源摘要。'
        }
        footer={
          <>
            <ActionButton disabled={submitting} onClick={() => setEnrollOpen(false)} type="button">
              取消
            </ActionButton>
            <ActionButton
              disabled={submitting}
              icon={<Send size={16} />}
              onClick={() => enroll()}
              tone="primary"
              type="button"
            >
              {submitting ? '正在提交' : '提交申请'}
            </ActionButton>
          </>
        }
        onClose={() => {
          if (!submitting) setEnrollOpen(false)
        }}
        open={enrollOpen}
        title="申请加入课程"
      >
        <TextAreaField
          label="申请理由"
          hint={`${applyReason.length} / 512`}
          maxLength={512}
          onValueChange={setApplyReason}
          placeholder="说明希望学习本课程的原因，可留空。"
          rows={5}
          value={applyReason}
        />
      </VNextDialog>
    </PageShell>
  )
}
