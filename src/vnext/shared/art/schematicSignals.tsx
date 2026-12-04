import { press, texture } from './schematicPrint'
import styles from './SchematicPlate.module.css'

/** 两套采样共用同一时间轴。中心突发事件先到，右侧留下衰减振荡。 */
function signalTrace(channel: number) {
  const samples = Array.from({ length: 221 }, (_, i) => {
    const x = i * 2 - 20
    const t = x - 173 - channel * 1.8
    const burst = Math.exp(-Math.pow(t / 63, 2)) * 26
    const echo = Math.exp(-Math.pow((t - 119) / 48, 2)) * 10
    const amplitude = (burst + echo + 2.8) * Math.sin(t * .115 + channel * .1)
    return `${x},${(amplitude + 3 * Math.sin(x / 51 + channel * .12)).toFixed(1)}`
  })
  return `M${samples.join('L')}`
}

const signalChannels = Array.from({ length: 12 }, (_, i) => signalTrace(i))

export function Timeline({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="320" fill={press.mint} />
      <path d="M0 0H200V160H0Z" fill={press.blue} />
      <path d="M200 0H400V80H200ZM0 160H300V240H0Z" fill={press.slate} />
      <path d="M300 80H400V160H300ZM100 240H300V320H100Z" fill={press.kraft} />
      <path d="M300 160H400V320H300Z" fill={press.blue} />
      <path d="M200 80H400V160H200ZM100 240H300V320H100Z" fill={texture(id, 'grid')} />
      <path d="M0 240H100V320H0Z" fill={texture(id, 'dots')} />
      <defs>
        <g id={`${id}-trace`} fill="none">
          {signalChannels.map((d, i) => <path key={i} transform={`translate(0 ${52 + i * 6.3})`} d={d} strokeWidth={i === 8 ? 2 : .85} />)}
        </g>
        <clipPath id={`${id}-reverse`}><rect x="200" width="200" height="80" /></clipPath>
      </defs>
      <use href={`#${id}-trace`} stroke={press.ink} />
      <use href={`#${id}-trace`} stroke={press.paper} clipPath={`url(#${id}-reverse)`} />
      <g fill="none" stroke={press.paper}>
        <path d="M0 196H400" strokeWidth=".7" strokeDasharray="2 4" />
        <path d={signalChannels[0]} transform="translate(0 198)" strokeWidth="1.7" />
        <path d={signalChannels[7]} transform="translate(0 201)" strokeWidth=".8" />
      </g>
      <g fill="none" stroke={press.ink}>
        <path d="M-1 279H410" />
        <path d={Array.from({ length: 48 }, (_, i) => `M${i * 9} 279v${i % 5 === 0 ? 9 : 3.5}`).join('')} strokeWidth=".85" />
        <path d="M174 125v32m0 84v32m-5-7 5 7 5-7" strokeWidth="1.15" />
      </g>
      <g color={press.paper}>
        <text x="214" y="19" className={styles.finePrint}>UTC</text>
        <text x="214" y="34" className={styles.legend}>01:00:00</text>
        <text x="13" y="179" className={styles.finePrint}>UTC+8</text>
      </g>
      <text x="180" y="305" className={styles.finePrint}>09:00:00</text>
    </>
  )
}

// 扫描一张不规则高程面；每圈共用三个连续谐波，避免同心圆替代等高线。
const contours = Array.from({ length: 21 }, (_, ring) => {
  const radius = 8 + ring * 6.6
  const points = Array.from({ length: 72 }, (_, i) => {
    const a = 2 * Math.PI * i / 72
    const r = radius * (1 + .11 * Math.sin(3 * a + ring * .035) + .08 * Math.cos(2 * a) + .035 * Math.cos(6 * a + .6))
    return `${(Math.cos(a) * r * 1.24 + ring * .85).toFixed(1)},${(Math.sin(a) * r * .75).toFixed(1)}`
  })
  return `M${points.join('L')}Z`
})

export function Topology({ id }: { id: string }) {
  const route = 'M-8 267L61 217L156 236L242 152L348 89L412 58'
  return (
    <>
      <rect width="400" height="320" fill={press.kraft} />
      <path d="M0 0H300V80H0ZM0 80H100V160H0ZM200 160H400V240H200Z" fill={press.mint} />
      <path d="M300 0H400V160H300ZM0 160H200V320H0Z" fill={press.blue} />
      <path d="M200 240H400V320H200Z" fill={press.slate} />
      <path d="M0 80H100V160H0ZM200 160H400V240H200Z" fill={texture(id, 'grid')} />
      <defs>
        <path id={`${id}-relief`} d={contours.join('')} />
        <clipPath id={`${id}-reverse`}><rect x="200" y="240" width="200" height="80" /></clipPath>
      </defs>
      <g fill="none" stroke={press.ink} strokeWidth=".85" opacity=".7">
        <use href={`#${id}-relief`} transform="translate(54 40) rotate(23)" />
        <use href={`#${id}-relief`} transform="translate(374 213) rotate(-65) scale(1.24 .83)" />
      </g>
      <g clipPath={`url(#${id}-reverse)`} fill="none" stroke={press.mint} strokeWidth=".7" opacity=".68">
        <use href={`#${id}-relief`} transform="translate(374 213) rotate(-65) scale(1.24 .83)" />
      </g>
      <path d="M-5 152L61 217L125 115L242 152L282 56L348 89M156 236L243 302L303 210L348 89" fill="none" stroke={press.ink} strokeWidth="1.1" strokeDasharray="4 4" />
      <path d={route} fill="none" stroke={press.paper} strokeWidth="6" strokeLinejoin="round" />
      <path d={route} fill="none" stroke={press.ink} strokeWidth="2.3" strokeLinejoin="round" />
      {[[61, 217], [156, 236], [242, 152], [348, 89]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="6.8" stroke={press.ink} strokeWidth="1.2" fill={press.paper} />
          <circle r="3.1" fill={press.ink} />
        </g>
      ))}
      <path d="M61 227v36H33M347 78V40h-24" stroke={press.ink} fill="none" strokeWidth="1" />
      <text x="32" y="276" className={styles.legend}>subnet A</text>
      <text x="318" y="32" className={styles.legend}>subnet B</text>
      <text x="220" y="297" className={styles.legend} color={press.paper}>3 hops</text>
    </>
  )
}
