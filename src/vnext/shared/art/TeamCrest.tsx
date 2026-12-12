import { ink } from './printmaking'
import styles from './TeamCrest.module.css'

/** 队徽在 36px 的搜索结果里也要能分辨，使用折纸的正反面与留白区分形状。 */
const papers = [
  [ink.gold, ink.navy, ink.red],
  [ink.navy, ink.ice, ink.water],
  [ink.rose, ink.iris, ink.red],
  [ink.sage, ink.black, ink.blue],
  [ink.iris, ink.rose, ink.gold],
]

/** 两翼共用一道中折线，合拢时形成向上的箭头。 */
function Flight({ front, back }: { front: string; back: string }) {
  return (
    <>
      <g className={styles.left}>
        <path fill={front} d="M50 11 8 67l27-9 15 31Z" />
        <path fill={back} d="M50 11 35 58l15 31Z" />
        <path d="M15 62 41 28M19 62l17-23" stroke={ink.white} opacity=".72" strokeWidth="1.3" />
      </g>
      <g className={styles.right}>
        <path fill={ink.white} d="M50 11 92 67l-27-9-15 31Z" />
        <path fill={front} d="M50 11 65 58 50 89Z" />
        <path fill={back} d="M65 58 50 89l27-18Z" />
      </g>
    </>
  )
}

/** 相向而行的两组弧线，中间保留一处交接点。 */
function Relay({ front, back }: { front: string; back: string }) {
  return (
    <>
      {[0, 180].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 50 50)`}>
          <g className={styles.left}>
            {[0, 1, 2].map((line) => {
              const r = 35 - line * 10
              return (
                <path key={r} fill="none" stroke={[front, back, ink.white][line]} strokeWidth="7"
                  d={`M${50 + r} 46a${r} ${r} 0 0 0 -${2 * r} 0`} />
              )
            })}
          </g>
        </g>
      ))}
      <circle fill={ink.gold} cx="50" cy="50" r="8" />
    </>
  )
}

/** 两组榫齿交错嵌合。 */
function Join({ front, back }: { front: string; back: string }) {
  return (
    <g transform="rotate(-30 50 50)">
      {[0, 180].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 50 50)`}>
          <g className={styles.left}>
            <path fill={angle ? ink.white : front} d={angle ? 'M20 20h18v12h24v12H38v12h24v12H38v12H20Z' : 'M20 20h42v12H38v12h24v12H38v12h24v12H20Z'} />
            <path fill={back} d="M20 20h7v60h-7z" />
          </g>
        </g>
      ))}
    </g>
  )
}

const forms = [Flight, Relay, Join]

export function TeamCrest({ seed, large }: { seed: number; large: boolean }) {
  const key = Math.abs(Math.trunc(seed))
  const [paper, front, back] = papers[key % papers.length]
  const Form = forms[key % forms.length]
  return (
    <svg aria-hidden="true" className={styles.crest} data-large={large || undefined} viewBox="0 0 100 100">
      <rect width="100" height="100" fill={paper} />
      <Form front={front} back={back} />
    </svg>
  )
}
