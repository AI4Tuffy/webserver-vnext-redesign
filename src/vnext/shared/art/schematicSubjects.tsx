import { arc, polar, press, texture } from './schematicPrint'
import styles from './SchematicPlate.module.css'

const dialTicks = Array.from({ length: 180 }, (_, i) => {
  const radius = i % 15 === 0 ? 160 : i % 5 === 0 ? 168 : 173
  return `M${polar(178, i * 2)}L${polar(radius, i * 2)}`
}).join('')
const residues = Array.from({ length: 7 }, (_, i) => polar(140, i * 360 / 7))
const heptagram = [0, 3, 6, 2, 5, 1, 4].map(i => residues[i]).join(' ')

export function Residues({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="320" fill={press.amber} />
      <rect width="200" height="320" fill={press.paper} />
      <rect width="200" height="320" fill={texture(id, 'dots')} />
      <g transform="translate(224 246)" stroke={press.ink} fill="none">
        <circle r="196" strokeWidth="2" />
        <circle r="191" strokeWidth=".8" />
        <circle r="181" strokeWidth="1.25" />
        <circle r="149" strokeWidth="1" />
        <path d={arc(186, -96, 42)} strokeWidth="6" />
        <path d={dialTicks} strokeWidth="1.2" />
        {Array.from({ length: 12 }, (_, i) => (
          <text key={i} transform={`rotate(${i * 30})`} y="-155" textAnchor="middle" className={styles.legend}>{i * 30}°</text>
        ))}
        <circle r="140" strokeWidth=".8" />
        <circle r="96" strokeWidth=".65" strokeDasharray="2 3" />
        <path d="M-204 0H206M0 -206V99" opacity=".46" strokeWidth=".7" strokeDasharray="8 3 1 3" />
        <polygon points={heptagram} fill={texture(id, 'hatch')} fillOpacity=".22" strokeWidth="1.8" />
        {residues.map((p, i) => (
          <g key={i} transform={`translate(${p})`}>
            <circle r="3.6" fill={press.ink} />
            <circle r="6.6" strokeWidth=".7" />
          </g>
        ))}
        <g transform="rotate(51.43)">
          <path d="M-3 21L0 -138L4 21Z" fill={press.clay} strokeWidth="1" />
        </g>
        <circle r="5" fill={press.paper} />
        <circle r="1.7" fill={press.ink} />
      </g>
      <g transform="translate(17 21)">
        <text className={styles.legend}>mod 7</text>
        <path d="M0 8H38" stroke={press.ink} />
        <text className={styles.finePrint} y="21">x ↦ x + 3</text>
      </g>
    </>
  )
}

/** 柱身的凹槽在两端回转，帽石与基座排线形成工程剖面的明暗。 */
function Column({ x, id }: { x: number; id: string }) {
  return (
    <g transform={`translate(${x} 0)`} stroke={press.ink} fill={press.stone} strokeLinejoin="round">
      <path d="M-32 -12H32V32H-32ZM-29 33H29V39H-29ZM-27 40H27Q26 48 20 51H-20Q-26 48 -27 40Z" />
      <path d="M-32 -12H-19V32H-32ZM-27 40H27Q26 48 20 51H-20Q-26 48 -27 40Z" fill={texture(id, 'hatch')} />
      <path d="M-20 51H20V58H-20ZM-19 58H19L23 275H-23ZM-23 276H23L29 281H-29ZM-29 282H29V289H-29ZM-34 290H34V302H-34ZM-39 303H39V328H-39Z" />
      <path d="M-35 303H39V310H-35ZM-28 282H29V286H-28Z" fill={texture(id, 'hatch')} />
      {[-15, -9, -3, 3, 9, 15].map(u => (
        <path key={u} d={`M${u - 1.5} 66q1.5 -7 3 0l${u * .19} 201q-1.8 7 -3.6 0Z`} strokeWidth=".75" />
      ))}
      <path d="M-25 35H25M-18 54H18M-32 294H32M-38 314H38" strokeWidth=".55" />
    </g>
  )
}

export function Requests({ id }: { id: string }) {
  return (
    <>
      <rect width="400" height="320" fill={press.stone} />
      <rect x="296" width="104" height="320" fill={press.kraft} />
      <rect x="296" width="104" height="320" fill={texture(id, 'grid')} />
      <g fill="none" stroke={press.ink} opacity=".52">
        <path d="M0 33H300M0 57H288M0 279H300M0 303H300" strokeWidth=".65" />
        <path d="M36 0V320M176 0V320M296 0V320" strokeWidth=".7" strokeDasharray="7 3 1 3" />
      </g>
      <Column id={id} x={63} />
      <Column id={id} x={209} />
      <g fill="none" stroke={press.ink}>
        <path d="M-30 2H248V9H-30ZM-30 14H248V23H-30Z" fill={texture(id, 'hatch')} />
        <path d="M-34 170C60 170 39 95 135 95H266C339 95 331 33 423 33" strokeWidth="11" stroke={press.stone} />
        {[0, 3.4, 6.8, 10.2, 13.6].map((v, i) => (
          <path key={v} d="M-34 170C60 170 39 95 135 95H266C339 95 331 33 423 33" transform={`translate(0 ${v})`} strokeWidth={i === 0 || i === 4 ? 1.6 : .62} />
        ))}
        <path d="M-14 213C63 213 69 164 137 164H257C335 164 339 101 424 101" strokeWidth="1.25" strokeDasharray="7 4" />
        <path d="M149 99l8 3-8 3m13 56-8 3 8 3" strokeWidth="1.2" />
        <path d="M255 105v43h13M276 164v34h31" strokeWidth=".72" />
        <circle cx="255" cy="105" r="2" fill={press.ink} />
        <circle cx="276" cy="164" r="2" fill={press.ink} />
      </g>
      <text x="271" y="150" className={styles.legend}>GET</text>
      <text x="310" y="201" className={styles.legend}>200 OK</text>
      <text x="104" y="258" className={styles.finePrint}>client ⇄ server</text>
    </>
  )
}
