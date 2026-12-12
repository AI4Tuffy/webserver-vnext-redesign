import { PopoverSelect } from '../../shared'
import { DiscreteFilter } from '../../shared/DiscreteFilter'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { practiceDifficultyLevels } from './usePracticeCatalog'

const labels = practiceDifficultyLevels.map(({ label }) => label)

export function PracticeDifficultyPicker({
  compact,
  level,
  customLabel,
  onSelect,
}: {
  compact: boolean
  level: number
  customLabel?: string
  onSelect: (level: number) => void
}) {
  const narrow = useMediaQuery('(max-width: 360px)')
  if (compact) {
    return (
      <PopoverSelect
        label="题目难度"
        options={labels.map((label, i) => ({ label: i === 0 ? '不限难度' : label, value: String(i) }))}
        onChange={(value) => onSelect(Number(value))}
        triggerLabel={customLabel ?? (narrow && level === 0 ? '难度' : undefined)}
        value={customLabel ? '' : String(level)}
      />
    )
  }
  return (
    <DiscreteFilter
      label="难度"
      fieldLabel="题目难度"
      options={labels}
      index={level}
      valueText={customLabel ?? labels[level]}
      onSelect={onSelect}
    />
  )
}
