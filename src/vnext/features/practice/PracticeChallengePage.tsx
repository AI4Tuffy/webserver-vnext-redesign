import { Check, Download, FileArchive } from 'lucide-react'
import { useCallback } from 'react'
import { useParams } from 'react-router'
import { DataState, EditorSection, EditorialPlate, LineStamp, MarkdownContent, PageHeader, PageShell, SplitWorkspace, StatusBadge } from '../../shared'
import { safeResourceHref } from '../../shared/urls'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { useVNextPageTitle } from '../../shared/useVNextPageTitle'
import { ChallengeArt } from '../games/challenges/ChallengeArt'
import { PracticeChallengeActions } from './PracticeChallengeActions'
import type { ExerciseDetailDto } from './api/practiceApi'
import { useExerciseDetail } from './api/practiceApi'
import { practiceTags } from './practiceTags'
import { practiceDifficultyLevels } from './usePracticeCatalog'
import styles from './PracticeChallengePage.module.css'

function ExerciseResources({ detail }: { detail: ExerciseDetailDto }) {
  const files = [
    { key: 'exercise', label: '题目附件', href: detail.context.url, size: detail.context.fileSize },
    ...detail.flags.filter((flag) => flag.attachmentUrl !== detail.context.url).map((flag) => ({
      key: `flag-${flag.id}`,
      label: flag.customName || flag.description || `Flag ${flag.orderIndex + 1} 附件`,
      href: flag.attachmentUrl,
      size: flag.attachmentFileSize,
    })),
  ].flatMap((file) => {
    const href = safeResourceHref(file.href)
    return href ? [{ ...file, href }] : []
  })

  if (!files.length) return null
  return (
    <EditorSection title="题目附件">
      <ul className={styles.files}>
        {files.map(({ key, label, href, size }) => (
          <li key={key}>
            <a className={styles.file} href={href} rel="noreferrer noopener" target="_blank">
              <FileArchive aria-hidden="true" size={19} />
              <span className={styles.fileName}>{label}</span>
              {size != null && <small className={styles.fileSize}>{size < 1024 ? `${size} B` : `${Math.ceil(size / 1024)} KB`}</small>}
              <Download aria-hidden="true" className={styles.download} size={17} />
            </a>
          </li>
        ))}
      </ul>
    </EditorSection>
  )
}

export function PracticeChallengePage() {
  const { id } = useParams()
  const compact = useMediaQuery('(max-width: 720px)')
  const exerciseId = Number(id)
  const valid = Number.isSafeInteger(exerciseId) && exerciseId > 0
  const { data: detail, error, mutate } = useExerciseDetail(valid ? exerciseId : 0)
  const refresh = useCallback(() => mutate(), [mutate])
  useVNextPageTitle(detail?.title ?? '练习题目')
  if (!valid || !detail) {
    const loading = valid && !error
    return (
      <PageShell>
        <DataState
          loading={loading}
          title={loading ? '题目加载中' : '无法打开题目'}
          description={loading ? '正在读取练习题面。' : '题目不存在、尚未开放或当前账户没有查看权限。'}
        />
      </PageShell>
    )
  }

  const difficulty = practiceDifficultyLevels.find(({ values }) => values.includes(detail.difficulty))?.label
  return (
    <PageShell className={styles.page}>
      <PageHeader
        title={compact ? (
          <span className={styles.title}>
            <LineStamp size="sm" category={detail.category} />
            {detail.title}
          </span>
        ) : detail.title}
        description={
          <span className={styles.metadata}>
            {detail.category && <span className={styles.category}>{detail.category}</span>}
            {detail.difficulty && <span>{difficulty ?? detail.difficulty}</span>}
            {practiceTags(detail.tags).map((tag) => <span className={styles.tag} key={tag}>#{tag}</span>)}
            {detail.solved && <StatusBadge icon={<Check size={13} />} tone="success">已完成</StatusBadge>}
          </span>
        }
        illustration={!compact && (
          <EditorialPlate slot="challenge-category"><ChallengeArt category={detail.category} /></EditorialPlate>
        )}
      />
      <SplitWorkspace
        asideWidth="wide"
        aside={<PracticeChallengeActions key={exerciseId} detail={detail} exerciseId={exerciseId} refresh={refresh} />}
      >
        <article aria-label="题面" className={styles.article}>
          <MarkdownContent source={detail.content || '暂无题目说明。'} />
          {Boolean(detail.hints?.length) && (
            <EditorSection title="题目提示">
              <ol className={styles.hints}>
                {detail.hints?.map((hint, index) => (
                  <li className={styles.hint} key={`${index}:${hint}`}><MarkdownContent source={hint} /></li>
                ))}
              </ol>
            </EditorSection>
          )}
          <ExerciseResources detail={detail} />
        </article>
      </SplitWorkspace>
    </PageShell>
  )
}
