import { Check, Download, FileArchive } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ChallengeDetailModel, ChallengeInfo, GameNotice } from '@Api'
import { EditorSection, MarkdownContent, StatusBadge, SurfaceCard } from '../../../shared'
import { LineStamp } from '../../../shared/art/LineStamp'
import { safeResourceHref } from '../../../shared/urls'
import styles from './ChallengeDesk.module.css'
import { ChallengeTime, ChallengeUpdates } from './ChallengeUpdates'
import { categoryLabel } from './challengeCategories'
import type { SessionSubmission } from './useFlagSubmission'

const places = ['一血', '二血', '三血']

function BloodStrip({ summary }: { summary: ChallengeInfo }) {
  const bloods = summary.bloods?.slice(0, places.length) ?? []
  if (!bloods.length) return null
  return (
    <ul aria-label="率先解题的队伍" className={styles.bloodStrip}>
      {bloods.map((blood, i) => (
        <li className={styles.blood} key={blood.id}>
          <span className={styles.place}>{places[i]}</span>
          <span>{blood.name}</span>
          {blood.submitTimeUtc != null && (
            <small className={styles.time}>
              <ChallengeTime value={blood.submitTimeUtc} />
            </small>
          )}
        </li>
      ))}
      {summary.solved > bloods.length && <li className={styles.otherTeams}>+{summary.solved - bloods.length} 队</li>}
    </ul>
  )
}

function attachmentName(url: string) {
  try {
    return decodeURIComponent(
      new URL(url, window.location.origin).pathname.split('/').filter(Boolean).at(-1) || '题目附件'
    )
  } catch {
    return '题目附件'
  }
}

function fileSize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })} ${units[unit]}`
}

export function ChallengeDesk({
  challenge,
  summary,
  solved,
  notices,
  submissions,
  children,
}: {
  challenge: ChallengeDetailModel
  summary?: ChallengeInfo
  solved: boolean
  notices: GameNotice[]
  submissions: SessionSubmission[]
  children: ReactNode
}) {
  const category = challenge.category ?? summary?.category
  const points = summary?.score ?? challenge.score
  const attachment = challenge.context
  const downloadUrl = safeResourceHref(attachment?.url)
  return (
    <SurfaceCard as="article" padding="none" className={styles.desk}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <LineStamp category={category} />
          <div className={styles.titles}>
            <h1 className={styles.title}>{challenge.title || summary?.title || `题目 ${challenge.id}`}</h1>
            <div className={styles.meta}>
              {category && <span>{categoryLabel(category)}</span>}
              {solved && (
                <StatusBadge tone="success" icon={<Check size={12} />}>
                  已完成
                </StatusBadge>
              )}
            </div>
          </div>
        </div>
        <div className={styles.signals}>
          {points != null && <span className={styles.points}>{points} 分</span>}
          {summary && <span className={styles.solvers}>{summary.solved} 队解出</span>}
          <ChallengeUpdates notices={notices} submissions={submissions} />
        </div>
      </header>
      {summary && <BloodStrip summary={summary} />}
      <div className={styles.body}>
        <MarkdownContent className={styles.prose} source={challenge.content || '暂无题目说明。'} />
        {summary?.disableBloodBonus && <small className={styles.note}>本题不计一血加分。</small>}
        {challenge.hints?.length ? (
          <EditorSection title="题目提示">
            {challenge.hints.map((hint, i) => (
              <MarkdownContent key={`${i}:${hint}`} source={hint} />
            ))}
          </EditorSection>
        ) : null}
        {downloadUrl && (
          <EditorSection title="题目附件">
            <a className={styles.attachment} href={downloadUrl} download rel="noreferrer noopener" target="_blank">
              <FileArchive aria-hidden size={21} />
              <span className={styles.attachmentName}>
                {attachmentName(downloadUrl)}
                {attachment?.fileSize != null && <small className={styles.note}>{fileSize(attachment.fileSize)}</small>}
              </span>
              <span className={styles.download}>
                <Download aria-hidden size={15} />
                下载
              </span>
            </a>
          </EditorSection>
        )}
        {children}
      </div>
    </SurfaceCard>
  )
}
