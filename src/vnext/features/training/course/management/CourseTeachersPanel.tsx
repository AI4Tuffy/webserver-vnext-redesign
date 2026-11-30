import { Search, Trash2, UserPlus } from 'lucide-react'
import { FormEvent, useState } from 'react'
import { Link } from 'react-router'
import { TrainingCourseModel, TrainingCourseTeacherCandidateModel, TrainingCourseTeacherRole } from '@Api'
import { DataTable } from '../../../../shared/DataView'
import { SelectField, TextField } from '../../../../shared/FormControls'
import { ActionButton, InlineFeedback, VNextDialog } from '../../../../shared/Interaction'
import { StatusPill } from '../../../../shared/Primitives'
import { SectionHeader } from '../../../../shared/Primitives'
import { IconButton } from '../../../../shared/Toolbar'
import { errorMessage } from '../../../../shared/errors'
import { trainingAdminApi } from '../../admin/trainingAdminApi'
import { formatTrainingDate } from '../../training'
import styles from './CourseManagement.module.css'

export function CourseTeachersPanel({
  course,
  onCourseChanged,
}: {
  course: TrainingCourseModel
  onCourseChanged: () => Promise<unknown>
}) {
  const courseId = course.id ?? 0
  const [addOpen, setAddOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [candidates, setCandidates] = useState<TrainingCourseTeacherCandidateModel[]>([])
  const [selectedTeacherId, setSelectedTeacherId] = useState('')
  const [searching, setSearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; message: string } | null>(null)

  const searchCandidates = async (event?: FormEvent) => {
    event?.preventDefault()
    setSearching(true)
    setFeedback(null)
    try {
      const response = await trainingAdminApi.findTeacherCandidates(courseId, keyword.trim() || null)
      const available = response.filter((candidate) => !candidate.alreadyTeacher)
      setCandidates(available)
      setSelectedTeacherId(available[0]?.userId ?? '')
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '教师搜索失败。') })
    } finally {
      setSearching(false)
    }
  }

  const addTeacher = async () => {
    if (!selectedTeacherId || saving) return
    setSaving(true)
    try {
      await trainingAdminApi.addTeacher(courseId, selectedTeacherId)
      await onCourseChanged()
      setAddOpen(false)
      setFeedback({ tone: 'success', message: '共同教师已添加。' })
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '添加教师失败。') })
    } finally {
      setSaving(false)
    }
  }

  const removeTeacher = async (teacherId?: string) => {
    if (!teacherId || saving) return
    setSaving(true)
    try {
      await trainingAdminApi.removeTeacher(courseId, teacherId)
      await onCourseChanged()
      setFeedback({ tone: 'success', message: '共同教师已移除。' })
    } catch (requestError) {
      setFeedback({ tone: 'danger', message: errorMessage(requestError, '移除教师失败。') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={styles.panel}>
      <SectionHeader
        actions={
          course.canManageTeachers ? (
            <ActionButton icon={<UserPlus size={17} />} onClick={() => setAddOpen(true)} type="button">
              添加教师
            </ActionButton>
          ) : null
        }
        description="共同教师可以维护课程内容；只有课程创建者和管理员可以调整教师成员。"
        title="授课教师"
      />
      {feedback ? <InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback> : null}
      <DataTable
        caption="授课教师"
        rows={course.teachers ?? []}
        rowKey={(teacher) => teacher.teacherId ?? teacher.userName ?? ''}
        emptyTitle="暂未指定教师"
        emptyDescription="课程成员维护后将显示在这里。"
        columns={[
          {
            id: 'name',
            header: '教师',
            render: (teacher) => (
              <div className={styles.identity}>
                {teacher.teacherId ? (
                  <Link to={`/users/${teacher.teacherId}`}>{teacher.realName || teacher.userName || '未命名教师'}</Link>
                ) : (
                  <strong>{teacher.realName || teacher.userName || '未命名教师'}</strong>
                )}
                <small>{teacher.userName || teacher.teacherId}</small>
              </div>
            ),
          },
          {
            id: 'role',
            header: '职责',
            render: (teacher) => (
              <StatusPill>{teacher.role === TrainingCourseTeacherRole.Owner ? '课程负责人' : '共同教师'}</StatusPill>
            ),
          },
          { id: 'time', header: '加入时间', render: (teacher) => formatTrainingDate(teacher.assignedAt) },
          ...(course.canManageTeachers
            ? [
                {
                  id: 'actions',
                  header: '操作',
                  render: (teacher: NonNullable<TrainingCourseModel['teachers']>[number]) =>
                    teacher.role !== TrainingCourseTeacherRole.Owner && (
                      <IconButton
                        size="sm"
                        label="移除教师"
                        disabled={saving}
                        onClick={() => void removeTeacher(teacher.teacherId)}
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    ),
                },
              ]
            : []),
        ]}
      />

      <VNextDialog
        description="仅教师及以上角色会出现在搜索结果中。"
        footer={
          <>
            <ActionButton onClick={() => setAddOpen(false)} type="button">
              取消
            </ActionButton>
            <ActionButton
              disabled={!selectedTeacherId || saving}
              icon={<UserPlus size={16} />}
              onClick={() => addTeacher()}
              tone="primary"
              type="button"
            >
              {saving ? '正在添加' : '添加教师'}
            </ActionButton>
          </>
        }
        onClose={() => setAddOpen(false)}
        open={addOpen}
        title="添加共同教师"
        wide
      >
        <form className={styles.searchForm} onSubmit={(event) => void searchCandidates(event)}>
          <TextField label="搜索教师" onValueChange={setKeyword} placeholder="输入姓名或用户名" value={keyword} />
          <ActionButton loading={searching} disabled={searching} icon={<Search size={16} />} type="submit">
            {searching ? '搜索中' : '搜索'}
          </ActionButton>
        </form>
        <SelectField label="选择教师" onValueChange={setSelectedTeacherId} value={selectedTeacherId}>
          <option value="">请选择搜索结果</option>
          {candidates.map((candidate) => (
            <option key={candidate.userId} value={candidate.userId}>
              {candidate.realName || candidate.userName} · {candidate.userName}
            </option>
          ))}
        </SelectField>
      </VNextDialog>
    </section>
  )
}
