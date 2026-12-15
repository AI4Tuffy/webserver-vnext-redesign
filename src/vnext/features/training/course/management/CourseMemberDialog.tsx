import { Search, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ActionButton, InlineFeedback, PopoverField, TextField, VNextDialog } from '../../../../shared'
import { errorMessage } from '../../../../shared/errors'
import { trainingAdminApi } from '../../api/trainingAdminApi'
import styles from './CourseManagement.module.css'

export function CourseMemberDialog({
  courseId,
  teacher = false,
  onClose,
  onAdded,
}: {
  courseId: number
  teacher?: boolean
  onClose: () => void
  onAdded: () => Promise<void>
}) {
  const name = teacher ? '教师' : '学员'
  const [keyword, setKeyword] = useState('')
  const [options, setOptions] = useState<{ value: string; label: string }[]>([])
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState<'search' | 'add' | null>(null)
  const [failure, setFailure] = useState('')

  async function search(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy('search')
    setFailure('')
    setOptions([])
    setSelected('')
    try {
      const query = keyword.trim() || null
      const candidates = teacher
        ? (await trainingAdminApi.findTeacherCandidates(courseId, query)).filter((c) => !c.alreadyTeacher)
        : (await trainingAdminApi.findStudentCandidates(courseId, query)).filter((c) => !c.alreadyEnrolled)
      const results = candidates.flatMap((c) =>
        c.userId
          ? [
              {
                value: c.userId,
                label:
                  [c.realName || c.userName, c.stdNumber || (c.realName && c.userName)].filter(Boolean).join(' · ') ||
                  c.userId,
              },
            ]
          : []
      )
      setOptions(results)
      setSelected(results[0]?.value ?? '')
      if (!results.length) setFailure('没有可添加的' + name + '。')
    } catch (error) {
      setFailure(errorMessage(error, name + '搜索失败。'))
    } finally {
      setBusy(null)
    }
  }

  async function add() {
    if (!selected || busy) return
    setBusy('add')
    setFailure('')
    try {
      if (teacher) await trainingAdminApi.addTeacher(courseId, selected)
      else await trainingAdminApi.addEnrollment(courseId, selected)
      await onAdded()
      onClose()
    } catch (error) {
      setFailure(errorMessage(error, '添加' + name + '失败。'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <VNextDialog
      open
      wide
      title={teacher ? '添加共同教师' : '添加学员'}
      description={teacher ? '仅教师及以上角色会出现在搜索结果中。' : '可按用户名、姓名、学号或邮箱搜索。'}
      onClose={() => {
        if (busy !== 'add') onClose()
      }}
      footer={
        <>
          <ActionButton disabled={busy === 'add'} onClick={onClose}>
            取消
          </ActionButton>
          <ActionButton
            disabled={!selected || !!busy}
            loading={busy === 'add'}
            icon={<UserPlus size={16} />}
            onClick={add}
            tone="primary"
          >
            添加{name}
          </ActionButton>
        </>
      }
    >
      <form className={styles.searchForm} onSubmit={search}>
        <TextField
          label={'搜索' + name}
          disabled={!!busy}
          onValueChange={(value) => {
            setKeyword(value)
            setOptions([])
            setSelected('')
            setFailure('')
          }}
          placeholder="输入姓名或用户名"
          value={keyword}
        />
        <ActionButton
          size="field"
          loading={busy === 'search'}
          disabled={!!busy}
          icon={<Search size={16} />}
          type="submit"
        >
          搜索
        </ActionButton>
      </form>
      <PopoverField
        label={'选择' + name}
        onChange={setSelected}
        value={selected}
        disabled={!options.length || !!busy}
        options={options.length ? options : [{ value: '', label: '请选择搜索结果' }]}
      />
      {failure && <InlineFeedback tone="danger">{failure}</InlineFeedback>}
    </VNextDialog>
  )
}
