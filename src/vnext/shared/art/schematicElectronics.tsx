import { arc, polar, press, texture } from './schematicPrint'
import styles from './SchematicPlate.module.css'

const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const bitTracks = signature.map((byte, track) =>
  Array.from({ length: 8 }, (_, bit) => {
    if (!(byte & (0x80 >> bit))) return ''
    return arc(80 + track * 13, -135 + bit * 29, -112 + bit * 29)
  }).join('')
)

export function Bytes({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="320" fill={press.ink} />
      <rect width="104" height="320" fill={press.forest} />
      <rect width="104" height="320" fill={texture(id, 'dots')} />
      <g transform="translate(313 191) rotate(-14)" stroke={press.paper} fill="none">
        <circle r="235" strokeWidth=".7" opacity=".7" />
        <circle r="224" strokeWidth="1.35" />
        <circle r="217" strokeWidth=".65" />
        {Array.from({ length: 29 }, (_, i) => <circle key={i} r={64 + i * 5.25} strokeWidth={i % 5 === 0 ? 1.2 : .68} opacity={i % 5 === 0 ? .86 : .54} />)}
        <path d={Array.from({ length: 96 }, (_, i) => `M${polar(216, i * 3.75)}L${polar(i % 8 === 0 ? 203 : 210, i * 3.75)}`).join('')} strokeWidth="1" />
        {bitTracks.map((d, i) => <path key={i} d={d} strokeWidth={i % 2 === 0 ? 3.6 : 2} />)}
        {[-146, -96, -51, 14, 65, 112].map(a => <path key={a} d={`M${polar(48, a)}L${polar(201, a)}`} opacity=".56" strokeWidth=".75" />)}
        <path d={arc(191, -116, -52)} stroke={press.forest} strokeWidth="6" />
        <circle r="48" strokeWidth="1.4" />
        <circle r="42" strokeWidth=".8" />
        <circle r="29" fill={press.paper} />
        <circle r="17" fill={press.ink} />
        <circle r="4" strokeWidth="1.3" />
        <path d="M-8 0H8M0 -8V8" strokeWidth=".7" />
        {[0, 120, 240].map(a => <circle key={a} transform={`rotate(${a})`} cy="-35" r="1.9" fill={press.paper} />)}
      </g>
      <g transform="translate(14 26)">
        <text className={styles.legend}>0x00</text>
        <path d="M0 7H42" stroke={press.ink} />
        <text y="20" className={styles.finePrint}>89 50</text>
        <text y="30" className={styles.finePrint}>4E 47</text>
      </g>
      <g color={press.paper}>
        <path d="M127 287H165l19 -20" stroke="currentColor" fill="none" strokeWidth=".8" />
        <text x="128" y="302" className={styles.finePrint}>PNG · 8 B</text>
      </g>
    </>
  )
}

/** 四组并行总线从芯片焊盘扇出，拐角留出等宽绝缘间隙。 */
function BusBank({ rotation }: { rotation: number }) {
  return (
    <g transform={`rotate(${rotation})`} fill="none" stroke={press.paper}>
      {Array.from({ length: 12 }, (_, i) => {
        const x = (i - 5.5) * 7.2
        const lead = 77 + Math.abs(i - 5.5) * 5
        const fan = (i - 5.5) * 6
        return (
          <g key={i}>
            <path d={`M${x} -54V-${lead}l${fan} -${Math.abs(fan)}v-86`} strokeWidth={i % 4 === 0 ? 1.7 : .8} />
            <rect x={x - 1.4} y="-67" width="2.8" height="8" fill={press.paper} />
            <circle cx={x + fan} cy={-lead - Math.abs(fan) - 86} r="2.5" strokeWidth="1" />
          </g>
        )
      })}
    </g>
  )
}

export function Circuit({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="320" fill={press.ink} />
      <rect width="104" height="320" fill={press.clay} />
      <rect width="104" height="320" fill={texture(id, 'hatch')} opacity=".32" />
      <g transform="translate(278 156) rotate(-29)">
        {[0, 90, 180, 270].map(rotation => <BusBank key={rotation} rotation={rotation} />)}
        <g stroke={press.paper} fill={press.ink}>
          <path d="M-53 -62H61V61H-61V-54Z" strokeWidth="1.6" />
          <rect x="-51" y="-51" width="102" height="102" strokeWidth=".8" />
          <rect x="-40" y="-40" width="80" height="80" strokeWidth="1.6" />
          <path d="M-32 -31H-4V0H-32ZM4 -31H32V-8H4ZM4 -1H32V31H4ZM-32 8H-4V31H-32Z" strokeWidth=".9" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M-29 ${-27 + i * 3.2}h22m14 29h22`} strokeWidth=".8" />)}
          <path d="M9 -25h18v11H9zM-27 14h18v11h-18z" fill={press.clay} strokeWidth=".7" />
          <circle cx="-52" cy="-52" r="2.3" fill={press.paper} />
        </g>
      </g>
      <g transform="translate(13 20)">
        <text className={styles.legend}>A ∧ B</text>
        <path d="M0 9H46M0 28h8v-6h11v6h10v-6h15" fill="none" stroke={press.ink} strokeWidth="1.05" />
        <text y="42" className={styles.finePrint}>Q / out</text>
      </g>
      <g color={press.paper}>
        <path d="M132 259h42l19 -20" fill="none" stroke="currentColor" strokeWidth=".8" />
        <text className={styles.finePrint} x="132" y="275">pin 01</text>
      </g>
    </>
  )
}
