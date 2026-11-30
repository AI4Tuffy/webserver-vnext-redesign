import { Check, Eye, Search, UserPlus, X } from 'lucide-react'
import { FormEvent, useMemo, useRef, useState } from 'react'
import {
  TrainingCourseEnrollmentStatus,
  TrainingCourseModel,
  TrainingCourseStudentCandidateModel,
  TrainingCourseStudentLearningDetailModel,
} from '@Api'
import { PaginationBar } from '../../../../shared/CatalogPagination'
import { DataTable } from '../../../../shared/DataView'
import { SelectField, TextField } from '../../../../shared/FormControls'
import { ActionButton, InlineFeedback, VNextDialog, DetailDrawer } from '../../../../shared/Interaction'
import { DataState, StatusPill } from '../../../../shared/Primitives'
import { SectionHeader } from '../../../../shared/Primitives'
import { IconButton } from '../../../../shared/Toolbar'
import { errorMessage } from '../../../../shared/errors'
import {
  trainingAdminApi,
  useTrainingAdminEnrollments,
  useTrainingAdminLearningSummaries,
} from '../../admin/trainingAdminApi'
import { formatTrainingDate } from '../../training'
import styles from './CourseManagement.module.css'
import { StudentLearningDetail } from './StudentLearningDetail'

const pageSize = 8

function enrollmentLabel(status?: TrainingCourseEnrollmentStatus) {
  if (status === TrainingCourseEnrollmentStatus.Approved) return '已通过'
  if (status === TrainingCourseEnrollmentStatus.Rejected) return '已拒绝'
  if (status === TrainingCourseEnrollmentStatus.Cancelled) return '已撤回'
  return '待审核'
}

function enrollmentTone(status?: TrainingCourseEnrollmentStatus): 'success' | 'warning' | 'neutral' {
  if (status === TrainingCourseEnrollmentStatus.Approved) return 'success'
  if (status === TrainingCourseEnrollmentStatus.Pending) return 'warning'
  return 'neutral'
}

export function CourseStudentsPanel({ course }: { course: TrainingCourseModel }) {
  const courseId = course.id ?? 0
  const enrollmentsRequest = useTrainingAdminEnrollments(courseId, Boolean(course.canManageEnrollments && courseId))
  const summariesRequest = useTrainingAdminLearningSummaries(courseId, Boolean(course.canManageEnrollments && courseId))
  const [page, setPage] = useState(1)
  const [addOpen, setAddOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [candidates, setCandidates] = useState<TrainingCourseStudentCandidateModel[]>([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<TrainingCourseStudentLearningDetailModel | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; message: string } | null>(null)
  const detailCacheRef = useRef(new Map<string, TrainingCourseStudentLearningDetailModel>())
  const detailRequestIdRef = useRef(0)

  const enrollments = enrollmentsRequest.data ?? []
  const summaries = summariesRequest.data ?? []
  const summaryMap = useMemo(() => new Map(summaries.map((item) => [item.userId, item])), [summaries])
  const rows = useMemo(
    () =>
      enrollments.map((enrollment) => ({
        enrollment,
        learning: summaryMap.get(enrollment.userId),
      })),
    [enrollments, summaryMap]
  )
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const visibleRows = rows.slice((Math.min(page, pageCount) - 1) * pageSize, Math.min(page, pageCount) * pageSize)

  const refresh = async () => {
    await Promise.all([enrollmentsRequest.mutate(), summariesRequest.mutate()])
  }

  const review = async (userId: string | undefined, status: TrainingCourseEnrollmentStatus) => {
    if (!userId || saving) return
    setSaving(true)
    setFeedback(null)
    try {
      await trainingAdminApi.reviewEnrollment(courseId, userId, status)
      await refresh()
      setFeedback({
        tone: 'success',
        message: status === TrainingCourseEnrollmentStatus.Approved ? '报名已通过。' : '报名已拒绝。',
      })
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '报名状态更新失败。') })
    } finally {
      setSaving(false)
    }
  }

  const searchCandidates = async (event?: FormEvent) => {
    event?.preventDefault()
    setSearching(true)
    setFeedback(null)
    try {
      const response = await trainingAdminApi.findStudentCandidates(courseId, keyword.trim() || null)
      const available = response.filter((candidate) => !candidate.alreadyEnrolled)
      setCandidates(available)
      setSelectedUserId(available[0]?.userId ?? '')
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '学员搜索失败。') })
    } finally {
      setSearching(false)
    }
  }

  const addStudent = async () => {
    if (!selectedUserId || saving) return
    setSaving(true)
    setFeedback(null)
    try {
      await trainingAdminApi.addEnrollment(courseId, selectedUserId)
      await refresh()
      setAddOpen(false)
      setCandidates([])
      setSelectedUserId('')
      setFeedback({ tone: 'success', message: '学员已加入课程。' })
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '添加学员失败。') })
    } finally {
      setSaving(false)
    }
  }

  const openDetail = async (userId?: string) => {
    if (!userId) return
    const requestId = detailRequestIdRef.current + 1
    detailRequestIdRef.current = requestId
    const cachedDetail = detailCacheRef.current.get(userId) ?? null
    setDetailOpen(true)
    setDetail(cachedDetail)
    setDetailLoading(!cachedDetail)
    try {
      const response = await trainingAdminApi.studentLearningDetail(courseId, userId)
      if (detailRequestIdRef.current !== requestId) return
      const nextDetail = response ?? null
      if (nextDetail) detailCacheRef.current.set(userId, nextDetail)
      setDetail(nextDetail)
    } catch (requestError) {
      if (detailRequestIdRef.current !== requestId) return
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '学员学习详情加载失败。') })
      if (!cachedDetail) setDetailOpen(false)
    } finally {
      if (detailRequestIdRef.current === requestId) setDetailLoading(false)
    }
  }

  if (!course.canManageEnrollments) {
    return <DataState description="当前账户没有查看课程学员信息的权限。" title="无法管理学员" />
  }

  return (
    <section className={styles.panel}>
      <SectionHeader
        actions={
          <ActionButton icon={<UserPlus size={17} />} onClick={() => setAddOpen(true)} type="button">
            添加学员
          </ActionButton>
        }
        title="学员与学习状态"
      />
      {feedback ? <InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback> : null}
      {!enrollmentsRequest.data && !enrollmentsRequest.error ? (
        <DataState loading title="学员数据加载中" />
      ) : enrollmentsRequest.error ? (
        <DataState description="请稍后刷新重试。" title="学员数据加载失败" />
      ) : rows.length ? (
        <>
          <DataTable
            caption="课程学员与学习状态"
            rows={visibleRows}
            rowKey={({ enrollment }) => enrollment.userId ?? enrollment.userName ?? ''}
            columns={[
              {
                id: 'student',
                header: '学员',
                render: ({ enrollment }) => (
                  <div className={styles.identity}>
                    <strong>{enrollment.realName || enrollment.userName || '未命名学员'}</strong>
                    <small>{enrollment.stdNumber || enrollment.userName || '—'}</small>
                  </div>
                ),
              },
              {
                id: 'status',
                header: '报名',
                render: ({ enrollment }) => (
                  <StatusPill tone={enrollmentTone(enrollment.status)}>{enrollmentLabel(enrollment.status)}</StatusPill>
                ),
              },
              {
                id: 'chapters',
                header: '章节',
                render: ({ enrollment, learning }) =>
                  `${learning?.completedChapterCount ?? enrollment.completedChapterCount ?? 0} / ${learning?.totalChapterCount ?? enrollment.totalChapterCount ?? 0}`,
              },
              {
                id: 'labs',
                header: '实验',
                visibility: 'desktop',
                render: ({ learning }) =>
                  `${learning?.challengeSolvedCount ?? 0} / ${learning?.challengeTotalCount ?? 0}`,
              },
              {
                id: 'theory',
                header: '理论',
                visibility: 'desktop',
                render: ({ learning }) => `${learning?.theoryPassedCount ?? 0} / ${learning?.theoryTotalCount ?? 0}`,
              },
              {
                id: 'activity',
                header: '最近活动',
                visibility: 'wide',
                render: ({ enrollment, learning }) =>
                  formatTrainingDate(learning?.lastActivityAt ?? enrollment.progressUpdatedAt),
              },
              {
                id: 'actions',
                header: '操作',
                align: 'right',
                render: ({ enrollment }) => (
                  <div className={styles.rowActions}>
                    <IconButton label="查看学习详情" size="sm" onClick={() => void openDetail(enrollment.userId)}>
                      <Eye size={16} />
                    </IconButton>
                    {enrollment.status === TrainingCourseEnrollmentStatus.Pending && (
                      <>
                        <IconButton
                          label="通过报名"
                          size="sm"
                          disabled={saving}
                          onClick={() => void review(enrollment.userId, TrainingCourseEnrollmentStatus.Approved)}
                        >
                          <Check size={16} />
                        </IconButton>
                        <IconButton
                          label="拒绝报名"
                          size="sm"
                          disabled={saving}
                          onClick={() => void review(enrollment.userId, TrainingCourseEnrollmentStatus.Rejected)}
                        >
                          <X size={16} />
                        </IconButton>
                      </>
                    )}
                  </div>
                ),
              },
            ]}
          />
          <PaginationBar
            label="学员分页"
            quiet
            page={Math.min(page, pageCount)}
            pageCount={pageCount}
            total={rows.length}
            onPageChange={setPage}
          />
        </>
      ) : (
        <DataState description="当前没有报名或被添加到课程的学员。" title="暂无课程学员" />
      )}

      <VNextDialog
        description="可按用户名、姓名、学号或邮箱搜索。"
        footer={
          <>
            <ActionButton onClick={() => setAddOpen(false)} type="button">
              取消
            </ActionButton>
            <ActionButton
              disabled={!selectedUserId || saving}
              icon={<UserPlus size={16} />}
              onClick={() => addStudent()}
              tone="primary"
              type="button"
            >
              {saving ? '正在添加' : '加入课程'}
            </ActionButton>
          </>
        }
        onClose={() => setAddOpen(false)}
        open={addOpen}
        title="添加课程学员"
        wide
      >
        <form className={styles.searchForm} onSubmit={(event) => void searchCandidates(event)}>
          <TextField label="搜索用户" onValueChange={setKeyword} placeholder="输入姓名、用户名或学号" value={keyword} />
          <ActionButton loading={searching} disabled={searching} icon={<Search size={16} />} type="submit">
            {searching ? '搜索中' : '搜索'}
          </ActionButton>
        </form>
        <SelectField label="选择学员" onValueChange={setSelectedUserId} value={selectedUserId}>
          <option value="">请选择搜索结果</option>
          {candidates.map((candidate) => (
            <option key={candidate.userId} value={candidate.userId}>
              {candidate.realName || candidate.userName} · {candidate.stdNumber || candidate.userName}
            </option>
          ))}
        </SelectField>
      </VNextDialog>

      <DetailDrawer
        description={
          detail
            ? `${detail.stdNumber || detail.userName || ''} · 最近活动 ${formatTrainingDate(detail.lastActivityAt)}`
            : undefined
        }
        onClose={() => setDetailOpen(false)}
        open={detailOpen}
        title={detail?.realName || detail?.userName || '学员学习详情'}
      >
        {detailLoading ? (
          <DataState loading title="详情加载中" />
        ) : detail ? (
          <StudentLearningDetail detail={detail} />
        ) : null}
      </DetailDrawer>
    </section>
  )
}
