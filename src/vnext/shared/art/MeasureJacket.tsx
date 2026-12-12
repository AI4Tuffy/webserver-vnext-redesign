import { ink } from './printmaking'
import { texture } from './schematicPrint'
import styles from './CourseJackets.module.css'

const columns = [
  [46, 56, ink.sage], [86, 111, ink.water], [126, 76, ink.rose],
  [166, 147, ink.red], [206, 93, ink.gold], [246, 125, ink.blue],
] as const
const ticks = Array.from({ length: 36 }, (_, index) =>
  `M289 ${209 - index * 5}h${index % 4 === 0 ? 11 : 5}`
).join('')

/** 读图先找基线，再把柱顶投到同一把量尺。人物的手和尺上滑块用不同图层。 */
export function MeasureJacket({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="250" fill={ink.paper} />
      <path d="M0 0h400v135l-78 17-121-21-113 11-88-9Z" fill={ink.ice} />
      <circle cx="92" cy="82" r="53" fill={ink.white} />
      <path d="M21 141 108 124l84 12 82-19 44 7 82-13v43H18Z" fill={ink.sage} />
      <path d="M0 0H400V250H0Z" fill={texture(id, 'dots')} opacity=".7" />
      <path d="M48 209h224l-25 15H20Zm243 0h96l-28 15h-95Z" fill={ink.navy} opacity=".19" />
      <path d="M33 209H385" stroke={ink.black} strokeWidth="1.7" />
      {columns.map(([x, h, color]) => (
        <g key={x} className={styles.bar}>
          <rect x={x} y={209 - h} width="26" height={h} fill={color} stroke={ink.black} strokeWidth="1.4" />
          <path d={`M${x + 13} ${210 - h}v${h - 2}`} stroke={ink.white} opacity=".39" />
          <path d={`M${x + 21} ${210 - h}v${h - 2}`} stroke={ink.black} strokeWidth="7" opacity=".19" />
        </g>
      ))}
      <path d="M286 29h18v180h-18Z" fill={ink.gold} stroke={ink.navy} strokeWidth="1.6" />
      <path d={ticks} fill="none" stroke={ink.black} strokeWidth="1.3" />
      <g className={styles.gauge}>
        <path className={styles.rule} d="M193 62H298" stroke={ink.navy} strokeWidth="1.65" strokeDasharray="4 3" />
        <path d="m275 62 12-6h21v12h-21Z" fill={ink.red} stroke={ink.black} strokeWidth="1.5" />
        <circle cx="297" cy="62" r="2" fill={ink.white} />
      </g>
      <g stroke={ink.black} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="m335 156 22 4 2 24 12 19-7 2-17-18-7-13-8 31-9-1 3-33Z" fill={ink.navy} />
        <path d="m334 165 7 9 4-7m9 3 2 14 10 15" fill="none" stroke={ink.ice} strokeWidth=".8" />
        <path d="m323 201 9 1-1 7h-18l1-3 7-2Zm40 1 8-3 6 9h-17l-1-3 5-1Z" fill={ink.black} />
        <path d="m316 133-10 6-2-4-6 2 3 9 9-1 12-5Z" fill={ink.paper} />
        <path d="M337 119q14 2 17 16l6 27-18 4-4-3-15 1 2-24-12 3-2-10 17-9Z" fill={ink.blue} />
        <path d="M336 111v9l-7 9 13-8 2-14Z" fill={ink.rose} />
        <path d="M327 98q-1 5-6 9l4 2 1 5 9 1 6-9-2-8Z" fill={ink.paper} />
        <path d="M324 102q8-2 11 3l2 5 4-2 3 6q10-9 1-15Z" fill={ink.black} />
        <path d="M316 96q1-2 10-1 9-10 17-5l7 6-1 5-18 1Z" fill={ink.red} />
        <path d="M328 105h1m8 2q1-4 3-1m-10 6 2-1m8 13-8 8-2 24" fill="none" />
        <path d="M317 122q-6-6-10-4l-5-5-5 2 3 7 8 1 7 6Z" fill={ink.paper} />
        <path d="m337 135-10 1-13-9 4-8 12 6 14-1q13 1 8 10l-18 6Z" fill={ink.blue} />
        <path d="m336 140 10 10m4-7-2-6m-23 20 12 1 2 4" fill="none" stroke={ink.ice} strokeWidth="1" />
      </g>
    </>
  )
}
