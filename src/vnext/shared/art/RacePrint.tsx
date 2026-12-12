import { ink, plateInk } from './printmaking'
import styles from './GamePrint.module.css'

function ribbon(lane: number) {
  const start = 46 + lane * 52
  const pair = 72 + Math.floor(lane / 2) * 104
  const side = lane < 4 ? 124 : 332
  return 'M-12 ' + start + 'H108L162 ' + pair + 'H258L328 ' + side + 'H427L534 228H641'
}

const strips = Array.from({ length: 8 }, (_, i) => ribbon(i)).join('')
const ladder = Array.from({ length: 115 }, (_, n) => 'M' + (n * 7) + ' 0v' + (n % 5 ? 8 : 23)).join('')

/** 八条折带沿赛程交叠，最后折成旗标。 */
export function Relay({ id, seed }: { id: string; seed: number }) {
  return (
    <>
      <rect width="820" height="456" fill={ink.rose} />
      <rect width="820" height="456" className={styles.fine} fill={plateInk(id, 'screen')} opacity=".36" />
      <circle cx="619" cy="229" r="178" fill={ink.paper} />
      <circle cx="619" cy="229" r="157" className={styles.fine} fill={plateInk(id, 'ruled')} />
      <g fill="none" strokeLinejoin="bevel">
        <path d={strips} stroke={ink.black} strokeWidth="33" transform="translate(0 10)" />
        <path d={strips} stroke={ink.black} strokeWidth="37" />
        <path d={strips} stroke={ink.white} strokeWidth="31" />
        <path d={strips} stroke={ink.blue} strokeWidth="19" strokeDasharray="4 5" />
        <path d={ribbon(2 + Math.floor(seed / 3) % 4)} className={styles.signal} pathLength="1" stroke={ink.red} strokeWidth="29" />
      </g>
      <path d="M638 329V102" stroke={ink.black} strokeWidth="9" strokeLinecap="round" />
      <circle cx="638" cy="99" r="10" fill={ink.black} />
      <path d="M643 108L779 146 644 195Z" fill={ink.red} stroke={ink.black} strokeWidth="3" />
      <path d="M643 108L712 166 644 195Z" fill={plateInk(id, 'cut')} />
      <path d="M643 108L669 154 712 166Z" fill={ink.black} />
      <circle cx="637" cy="228" r="23" fill={ink.black} />
      <circle cx="637" cy="228" r="10" fill={ink.gold} />
      <rect width="820" height="456" className={styles.fine} fill={plateInk(id, 'fibres')} opacity=".53" />
    </>
  )
}

const lanes = [
  'M-30 273H122V217H218V205H318V159H416V121H507V93H738',
  'M-30 340H148V293H263V266H451V197H566V143H695',
  'M-30 395H241V338H383V302H538V249H738',
]

/** 复盘取景框。在终点线冻结三条阶梯曲线，不展示模拟名次或分数。 */
export function Finish({ id, seed }: { id: string; seed: number }) {
  const accent = seed % 2 ? ink.iris : ink.blue
  return (
    <>
      <defs>
        <pattern id={id + '-finish'} width="54" height="54" patternUnits="userSpaceOnUse">
          <path d="M0 0h27v27H0ZM27 27h27v27H27Z" fill={ink.black} />
        </pattern>
      </defs>
      <rect width="820" height="456" fill={ink.gold} />
      <rect x="610" width="210" height="456" fill={ink.white} />
      <rect x="621" width="210" height="456" fill={'url(#' + id + '-finish)'} />
      <rect width="610" height="456" className={styles.fine} fill={plateInk(id, 'screen')} opacity=".56" />
      <path d="M-30 395H241V338H383V302H538V249H611V456H-30Z" fill={accent} />
      <path d="M-30 340H148V293H263V266H451V197H566V143H611V249H538V302H383V338H241V395H-30Z" fill={ink.red} />
      <path d="M-30 340H148V293H263V266H451V197H566V143H611V93H507V121H416V159H318V205H218V217H122V273H-30Z" fill={ink.paper} />
      <path d={ladder} stroke={ink.black} strokeWidth="1.9" />
      <g fill="none" strokeLinejoin="round">
        <path d={lanes.join('')} stroke={ink.black} strokeWidth="19" />
        <path d={lanes.join('')} stroke={ink.white} strokeWidth="11" />
        <path d={lanes[0]} stroke={ink.red} strokeWidth="7" className={styles.signal} pathLength="1" />
      </g>
      <g className={styles.shutter}>
        <path d="M610 0V456" stroke={ink.black} strokeWidth="5" />
        {[93,143,249].map(y => (
          <g key={y} transform={'translate(610 ' + y + ')'}>
            <circle r="17" fill={ink.white} stroke={ink.black} strokeWidth="5" />
            <circle r="9" fill={ink.red} />
          </g>
        ))}
      </g>
      <rect width="820" height="456" className={styles.fine} fill={plateInk(id, 'fibres')} opacity=".85" />
    </>
  )
}
