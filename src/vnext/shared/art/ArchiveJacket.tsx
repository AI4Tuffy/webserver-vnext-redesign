import { ink } from './printmaking'
import { texture } from './schematicPrint'
import styles from './CourseJackets.module.css'

const islands = 'M0 93 9 89l16 1 22-8 20-1 7-4 38 4 13 7 19 1v19H0Z'

/** 正片、负片共用地平线、光源和灯塔的轮廓。两个时区的纸签记录了同一瞬间。 */
function Lighthouse({ id, negative }: { id: string; negative: boolean }) {
  const light = negative ? ink.ice : ink.white
  const dark = negative ? ink.white : ink.navy
  const shade = negative ? ink.navy : ink.red
  return (
    <g transform="translate(10 11)">
      <rect width="144" height="119" fill={negative ? ink.iris : ink.gold} />
      <circle cx="49" cy="47" r="30" fill={light} />
      <path d="M0 55h30l7 2h24M106 24h21l4-2h13M3 73h53M102 59h39" fill="none" stroke={light} strokeWidth="2" />
      <path d={islands} fill={dark} />
      <rect y="99" width="144" height="20" fill={negative ? light : ink.blue} />
      <path d="M2 103h43m3 0h10m-41 7h11m3 0h38m19-5h25m3 0h17m-51 8h56m-85 2h17" fill="none" stroke={shade} />
      <path d="M67 84 73 36h18l6 48Z" fill={light} stroke={shade} strokeWidth="1.2" />
      <path d="M84 36h7l6 48H86ZM70 58h24l1 9H69Z" fill={shade} />
      <path d="M70 39h23v5H70ZM73 27l9-7 10 7ZM76 73h5v11h-5ZM76 50h4v4h-4Z" fill={dark} />
      <path d="M75 38V28h14v10ZM82 20v-6" fill="none" stroke={dark} strokeWidth="2" />
      <path d="M78 32 4 20v18Z" fill={light} opacity=".59" />
      <path d="M103 42q4-3 8 1 2-6 7-5m0-7q3-2 6 1 1-4 5-4" stroke={dark} strokeWidth="1.4" fill="none" />
      <rect width="144" height="119" fill={texture(id, 'dots')} />
    </g>
  )
}

function Exposure({ id, negative }: { id: string; negative: boolean }) {
  return (
    <g className={negative ? styles.later : styles.earlier}>
      <path d="M4 6H169V173H4Z" fill={ink.black} opacity=".64" />
      <path d="M0 0h164v168H0Z" fill={ink.white} stroke={ink.black} strokeWidth="1.2" />
      <Lighthouse id={id} negative={negative} />
      <text x="82" y="154" fontSize="15" fontWeight="600" fill={ink.black} textAnchor="middle">
        {negative ? '06:18 UTC' : '14:18 +08'}
      </text>
      <path d="M60 6h12l4-3h21" fill="none" stroke={ink.black} opacity=".42" />
    </g>
  )
}

export function ArchiveJacket({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="250" fill={ink.sage} />
      <rect width="400" height="250" fill={texture(id, 'grid')} opacity=".31" />
      <path d="M25 35h182l15-13h87l9 12h77v202H25Z" fill={ink.ice} stroke={ink.navy} strokeWidth="1.2" />
      <path d="M25 43h370v190H25Z" fill={ink.water} />
      <path d="M33 43v191M387 43v191" stroke={ink.navy} strokeDasharray="3 4" />
      <g transform="translate(37 64) rotate(-7)"><Exposure id={id} negative={false} /></g>
      <g transform="translate(219 39) rotate(6)"><Exposure id={id} negative /></g>
      <g className={styles.thread}>
        {[189, 231].map(x => <circle key={x} cx={x} cy="138" r="6" fill={ink.paper} stroke={ink.black} strokeWidth="2" />)}
        <path d="M189 139c24-4 38-2 42-1s9 13 0 16q-5 2-7 1M189 139c-8 0-6-8-1-7m1 7-11 18"
          stroke={ink.red} strokeWidth="4.2" fill="none" pathLength="1" className={styles.trace} />
      </g>
    </>
  )
}
