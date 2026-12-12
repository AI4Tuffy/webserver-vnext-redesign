import type { ProgressCount } from '../../shared/ProgressFigures'
import type { ExerciseInfoDto } from './api/practiceApi'

function countExercise(group: Map<string, ProgressCount>, key: string, exercise: ExerciseInfoDto) {
  const tally = group.get(key) ?? { total: 0, solved: 0, pending: 0 }
  tally.total++
  if (exercise.solved) tally.solved++
  else if (exercise.userSubmissionCount > 0) tally.pending++
  group.set(key, tally)
}

export function calculatePracticeStats(exercises: ExerciseInfoDto[]) {
  const byCategory = new Map<string, ProgressCount>()
  const byDifficulty = new Map<string, ProgressCount>()
  const pending: ExerciseInfoDto[] = []
  const untouched: ExerciseInfoDto[] = []
  let solved = 0
  let submissions = 0
  let accepted = 0
  for (const exercise of exercises) {
    if (exercise.solved) solved++
    else if (exercise.userSubmissionCount > 0) pending.push(exercise)
    else untouched.push(exercise)
    submissions += exercise.userSubmissionCount
    accepted += exercise.userAcceptedCount
    countExercise(byCategory, exercise.category?.trim() || '未分类', exercise)
    countExercise(byDifficulty, exercise.difficulty?.trim() || '未标注', exercise)
  }
  const accuracy = submissions ? Math.round(accepted / submissions * 100) : null
  const seen = [...byCategory.values()].filter(({ solved, pending }) => solved + pending > 0).length
  return { total: exercises.length, solved, pending, untouched, submissions, accepted, accuracy, byCategory, byDifficulty, seen }
}

export type PracticeStats = ReturnType<typeof calculatePracticeStats>
