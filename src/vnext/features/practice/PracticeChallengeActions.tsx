import { useMemo, useState } from 'react'
import { AnswerResult } from '@Api'
import { FlagSubmission } from '../challenge-runtime/FlagSubmission'
import { InstanceControl } from '../challenge-runtime/InstanceControl'
import type { ChallengeFeedback } from '../challenge-runtime/types'
import { submitFlag, type ExerciseDetailDto } from './api/practiceApi'
import { usePracticeInstance } from './usePracticeInstance'
import styles from './PracticeChallengePage.module.css'

export function PracticeChallengeActions({ detail, exerciseId, refresh }: {
  detail: ExerciseDetailDto
  exerciseId: number
  refresh: () => Promise<ExerciseDetailDto | undefined>
}) {
  const instance = usePracticeInstance({ exerciseId, detail, refreshDetail: refresh })
  const [value, setValue] = useState('')
  const [chosenStep, setChosenStep] = useState<number | null>(null)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<ChallengeFeedback | null>(null)
  const solvedFlagIds = useMemo(() => new Set(detail.solvedFlagIds ?? []), [detail.solvedFlagIds])
  const flags = detail.flags.map(({ id, orderIndex, customName, description }) => ({
    id, orderIndex, description: customName || description,
  }))
  const available = flags.filter((flag) => !solvedFlagIds.has(flag.id))
  const activeFlagId = available.find((flag) => flag.id === chosenStep)?.id ?? available[0]?.id ?? flags[0]?.id ?? null

  async function submit() {
    if (!value.trim() || pending || detail.solved) return
    setPending(true)
    setFeedback(null)
    try {
      const result = await submitFlag(exerciseId, value, activeFlagId ?? undefined)
      if (result?.status === 'Accepted') {
        setFeedback({ tone: 'success', message: '回答正确！', result: AnswerResult.Accepted })
        setValue('')
        await refresh()
      } else if (result?.status === 'WrongAnswer') {
        setFeedback({ tone: 'danger', message: '答案错误，请重试', result: AnswerResult.WrongAnswer })
      } else {
        setFeedback({ tone: 'danger', message: '提交失败', result: 'Error' })
      }
    } catch {
      setFeedback({ tone: 'danger', message: '提交异常，请稍后再试', result: 'Error' })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className={styles.actions}>
      {(detail.type === 'StaticContainer' || detail.type === 'DynamicContainer') && <InstanceControl controller={instance} />}
      <FlagSubmission
        activeFlagId={activeFlagId}
        challenge={{ flags, attempts: detail.attempts, limit: detail.limit }}
        disabledReason={null}
        feedback={feedback}
        onFlagChange={setChosenStep}
        onSubmit={submit}
        onValueChange={setValue}
        pending={pending}
        solved={detail.solved}
        solvedFlagIds={solvedFlagIds}
        value={value}
      />
    </div>
  )
}
