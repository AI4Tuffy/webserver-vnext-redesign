import { ReactNode, useId } from 'react'
import { DetailedGameInfoModel } from '@Api'
import { StatusBadge } from '../../shared/Primitives'
import { SpecItem, SpecStrip } from '../../shared/SpecStrip'
import styles from './GameFacts.module.css'
import { formatGameTime, type GameListStatus, gameStatusLabel, gameStatusTone, participationLabel } from './gameCatalog'

/** 剩余时间拆成「天、小时、分钟」；不满一天时省去天，始终写出分钟。 */
export function durationParts(ms: number): Array<[number, string]> {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000))
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  const parts: Array<[number, string]> = []
  if (days) parts.push([days, '天'])
  if (days || hours) parts.push([hours, '小时'])
  parts.push([minutes, '分钟'])
  return parts
}

/** 最后一小时保留秒级读数，避免开赛或交卷前只看到「剩余 0 分钟」。 */
function Duration({ ms }: { ms: number }) {
  const seconds = Math.ceil(ms / 1000)
  const parts = durationParts(seconds * 1000)
  if (seconds < 3600) parts.push([seconds % 60, '秒'])
  return (
    <>
      {parts.map(([value, unit]) => (
        <span className={styles.durationPart} key={unit}>
          {value}
          <small className={styles.unit}>{unit}</small>
        </span>
      ))}
    </>
  )
}

/** 时间轴与票根各司其职。赛程有缺失时只展示已知状态和倒计时。 */
export function GameTimeline({
  start,
  end,
  now,
  state,
}: {
  start?: number
  end?: number
  now: number
  state: GameListStatus
}) {
  const hatchId = `timeline-hatch-${useId().replace(/:/g, '')}`
  const target = state === 'upcoming' ? start : state === 'ongoing' ? end : undefined
  const ratio = start && end && end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 0

  return (
    <section aria-label="比赛进程" className={styles.timeline} data-state={state}>
      <div className={styles.timelineHead}>
        <StatusBadge tone={gameStatusTone(state)}>{gameStatusLabel(state)}</StatusBadge>
        {target != null && target > now && (
          <strong className={styles.summary} role="timer">
            {state === 'upcoming' ? '距开始' : '剩余'}
            <Duration ms={target - now} />
          </strong>
        )}
      </div>
      {start && end && end > start ? (
        <>
          <svg aria-hidden="true" className={styles.timelineBar}>
            <defs>
              <pattern height="7" id={hatchId} patternTransform="rotate(45)" patternUnits="userSpaceOnUse" width="7">
                <line className={styles.hatchLine} strokeWidth="2.2" x1="0" x2="0" y1="0" y2="7" />
              </pattern>
            </defs>
            <rect className={styles.track} height="7" width="100%" y="4" />
            <rect fill={`url(#${hatchId})`} height="7" width="100%" y="4" />
            {ratio > 0 && <rect className={styles.fill} height="7" width={`${ratio * 100}%`} y="4" />}
            {state === 'ongoing' && (
              <line className={styles.tick} x1={`${ratio * 100}%`} x2={`${ratio * 100}%`} y1="0" y2="15" />
            )}
          </svg>
          <div className={styles.timelineEnds}>
            <span>
              <time className={styles.date} dateTime={new Date(start).toISOString()}>
                {formatGameTime(start)}
              </time>{' '}
              开始
            </span>
            <span>
              <time className={styles.date} dateTime={new Date(end).toISOString()}>
                {formatGameTime(end)}
              </time>{' '}
              结束
            </span>
          </div>
        </>
      ) : null}
    </section>
  )
}

/**
 * 比赛事实栏：赛制（每队人数）、已报名队伍、赛区，以及只在设置了时出现的邀请码、Writeup 与赛后练习。
 * 每一项都来自比赛设置，不补写不存在的规则。
 */
export function GameFacts({ game }: { game: DetailedGameInfoModel }) {
  const divisionNames = (game.divisions ?? []).map((division) => division.name).filter(Boolean) as string[]
  const facts: Array<[string, ReactNode]> = [['赛制', participationLabel(game.limit)]]
  if (game.teamCount != null) facts.push(['已报名', `${game.teamCount} 支队伍`])
  if (divisionNames.length) facts.push(['赛区', divisionNames.join('、')])
  if (game.inviteCodeRequired) facts.push(['邀请码', '报名时需要'])
  if (game.writeupRequired) facts.push(['Writeup', '赛后需要提交'])
  if (game.practiceMode) facts.push(['赛后练习', '结束后开放'])

  return (
    <SpecStrip className={styles.facts}>
      {facts.map(([label, value]) => (
        <SpecItem key={label} label={label} value={<span className={styles.factValue}>{value}</span>} />
      ))}
    </SpecStrip>
  )
}
