import { Fragment } from 'react'
import styles from './SchematicPlate.module.css'

/** Z/7Z 中每次加三，七步后回到零。右侧记录一次迭代，可对照钟面检查。 */
export function Residues() {
  const dial = Array.from({ length: 7 }, (_, i) => {
    const angle = i * 2 * Math.PI / 7 - Math.PI / 2
    return { x: Math.cos(angle), y: Math.sin(angle) }
  })
  const star = [0, 3, 6, 2, 5, 1, 4].map((i) => `${99 + 52 * dial[i].x},${91 + 52 * dial[i].y}`).join(' ')
  return (
    <>
      <path className={styles.construction} d="M27 91h145M99 19v143" />
      <circle cx="99" cy="91" r="52" />
      <circle className={styles.construction} cx="99" cy="91" r="43" />
      <polygon points={star} />
      {dial.map(({ x, y }, i) => (
        <Fragment key={i}>
          <circle className={i === 3 ? styles.wash : styles.node} cx={99 + 52 * x} cy={91 + 52 * y} r={i === 3 ? 3.8 : 2.5} />
          <text className={styles.label} x={99 + 65 * x} y={94 + 65 * y} textAnchor="middle">{i}</text>
        </Fragment>
      ))}
      <path className={styles.guide} d="M165 60h78M165 124h78" />
      <text className={styles.micro} x="165" y="52">mod 7</text>
      <text className={styles.label} x="165" y="85">x ↦ x + 3</text>
      <text className={styles.micro} x="165" y="105">0 → 3 → 6</text>
    </>
  )
}

/** 箭头两端位于独立的生命线上，时间自上而下。 */
export function Requests() {
  const messages = [
    { y: 54, from: 53, to: 227, label: 'GET /index' },
    { y: 82, from: 227, to: 53, label: '200 OK' },
    { y: 110, from: 53, to: 227, label: 'GET /session' },
    { y: 138, from: 227, to: 53, label: '401' },
  ]
  return (
    <>
      <path className={styles.guide} d="M32 35h42m132 0h42" />
      <path className={styles.construction} d="M53 36v123m174-123v123" />
      <text className={styles.label} x="53" y="28" textAnchor="middle">client</text>
      <text className={styles.label} x="227" y="28" textAnchor="middle">server</text>
      {messages.map(({ y, from, to, label }, i) => {
        const back = to < from ? 6 : -6
        return (
          <g className={i === 3 ? styles.accent : undefined} key={label}>
            <path d={`M${from} ${y}L${to} ${y + 9}m${back} -4l${-back} 4 ${back} 3`} />
            <circle className={styles.node} cx={from} cy={y} r="2.2" />
            <text className={styles.label} x="140" y={y - 3} textAnchor="middle">{label}</text>
          </g>
        )
      })}
    </>
  )
}

export function Bytes() {
  const rows = [['89', '50', '4E', '47'], ['0D', '0A', '1A', '0A'], ['00', '00', '00', '0D']]
  return (
    <>
      <text className={styles.micro} x="21" y="32">offset</text>
      <text className={styles.micro} x="239" y="32">hex</text>
      <rect className={styles.wash} x="66" y="47" width="176" height="52" rx="2" />
      <path d="M66 47h176v78H66z" />
      <path className={styles.guide} d="M110 47v78m44-78v78m44-78v78M66 73h176m-176 26h176" />
      {rows.map((row, r) => (
        <Fragment key={r}>
          <text className={styles.micro} x="53" y={63 + 26 * r} textAnchor="end">{['0x00', '0x04', '0x08'][r]}</text>
          {row.map((value, c) => <text className={styles.label} key={c} x={88 + 44 * c} y={64 + 26 * r} textAnchor="middle">{value}</text>)}
        </Fragment>
      ))}
      {[0, 1, 2, 3].map((c) => <text className={styles.micro} key={c} x={88 + 44 * c} y="36" textAnchor="middle">+{c}</text>)}
      <g className={styles.accent}>
        <path d="M246 48h6v50h-6M252 98v48h-58" />
        <text className={styles.micro} x="187" y="149" textAnchor="end">PNG signature · 8 B</text>
      </g>
    </>
  )
}

export function Timeline() {
  return (
    <>
      <path className={styles.guide} d="M71 57h180M71 115h180M85 53v8m46-8v8m46-8v8m46-8v8M85 111v8m46-8v8m46-8v8m46-8v8" />
      <path className={styles.construction} d="M99 57v58m80-58v58m48-58v58" />
      <text className={styles.label} x="60" y="60" textAnchor="end">UTC</text>
      <text className={styles.label} x="60" y="118" textAnchor="end">UTC+8</text>
      <text className={styles.micro} x="99" y="43" textAnchor="middle">01:00</text>
      <text className={styles.micro} x="179" y="43" textAnchor="middle">06:00</text>
      <text className={styles.micro} x="227" y="43" textAnchor="middle">09:00</text>
      <text className={styles.micro} x="99" y="133" textAnchor="middle">09:00</text>
      <text className={styles.micro} x="179" y="133" textAnchor="middle">14:00</text>
      <text className={styles.micro} x="227" y="133" textAnchor="middle">17:00</text>
      <g className={styles.accent}>
        <path d="M179 63v44m-3-4 3 4 3-4" />
        <text className={styles.label} x="189" y="90">+8 h</text>
      </g>
      {[99, 179, 227].map(x => (
        <Fragment key={x}>
          <circle className={x === 179 ? styles.wash : styles.node} cx={x} cy="57" r="3.5" />
          <circle className={x === 179 ? styles.wash : styles.node} cx={x} cy="115" r="3.5" />
        </Fragment>
      ))}
    </>
  )
}
