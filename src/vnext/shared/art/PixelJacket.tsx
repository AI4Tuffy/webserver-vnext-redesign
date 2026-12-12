import { ink } from './printmaking'
import { texture } from './schematicPrint'
import styles from './CourseJackets.module.css'

const swatches = { r: ink.red, g: ink.gold, n: ink.navy, s: ink.sage, b: ink.blue, p: ink.rose }
const flower = [
  '................',
  '......pp.rr.....',
  '.....prrrrrr....',
  '....rrrrrrrrr...',
  '...pprrrrrrrrp..',
  '...prrnggnrrrp..',
  '....rrnggnrrr...',
  '.....rrnnrrr....',
  '......rppr......',
  '..ss....n.......',
  '...nss..n..ssb..',
  '....bns.n.snb...',
  '......nbnsb.....',
  '........n.......',
  '.......n........',
  '.......n........',
]

const paths = Object.entries(swatches).map(([key, color]) => ({
  color,
  d: flower.map((row, y) => Array.from(row, (v, x) => v === key ? `M${x} ${y}h1v1h-1Z` : '').join('')).join(''),
})).filter(({ d }) => d)

function PixelPrint() {
  return (
    <>
      <rect width="16" height="16" fill={ink.ice} />
      {paths.map(({ color, d }) => <path key={color} d={d} fill={color} />)}
    </>
  )
}

/** 同一张像素底片印两次。放大镜正中取 (8, 4) 这一格，拆成印刷橙的三个 RGB 字节。 */
export function PixelJacket({ id }: { id: string }) {
  const lens = id + '-pixel-lens'
  return (
    <>
      <defs><clipPath id={lens}><circle cx="304" cy="102" r="61" /></clipPath></defs>
      <rect width="400" height="250" fill={ink.navy} />
      <rect width="400" height="250" fill={texture(id, 'grid')} opacity=".64" />
      <path d="M28 0H236V250H28Z" fill={ink.black} />
      <path d="M51 0H213V25H51ZM51 224H213V250H51Z" fill={ink.sage} opacity=".74" />
      {[34, 218].map(x => (
        <path key={x} fill={ink.paper} d={Array.from({ length: 13 }, (_, i) => `M${x} ${20 * i - 1}h11v9h-11Z`).join('')} />
      ))}
      <g transform="translate(52 42) scale(10)"><PixelPrint /></g>
      <path d={Array.from({ length: 15 }, (_, i) => `M${62 + i * 10} 42v160M52 ${52 + i * 10}h160`).join('')}
        stroke={ink.black} strokeWidth=".45" opacity=".33" />
      <text x="52" y="38" fontSize="9" fill={ink.gold}>+ 00</text>
      <text x="211" y="215" textAnchor="end" fontSize="9" fill={ink.gold}>+ FF</text>
      <path d="M142 82 289 38M142 92 283 164" stroke={ink.white} strokeWidth="1.35" strokeDasharray="4 3" />
      <rect x="131" y="81" width="12" height="12" fill="none" stroke={ink.white} strokeWidth="2" />
      <g className={styles.lens}>
        <circle cx="307" cy="107" r="68" fill={ink.black} />
        <circle cx="304" cy="102" r="67" fill={ink.paper} />
        <g clipPath={`url(#${lens})`}>
          <g transform="translate(-2 -60) scale(36)"><PixelPrint /></g>
          <path d="M250 40v124m36-124v124m36-124v124m36-124v124M241 48h126M241 84h126M241 120h126M241 156h126"
            fill="none" stroke={ink.black} opacity=".68" />
          <rect x="286" y="84" width="36" height="36" stroke={ink.white} fill="none" strokeWidth="3" />
          <path d="M248 97a57 57 0 0 1 51-51" fill="none" stroke={ink.white} strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="304" cy="102" r="62" fill="none" stroke={ink.black} strokeWidth="2" />
      </g>
      <g className={styles.channel} textAnchor="middle">
        <path d="M304 170v10M260 188v-8h88v8M304 180v8" stroke={ink.white} strokeWidth="1.2" fill="none" />
        {['E1', '55', '30'].map((value, index) => (
          <g key={value} transform={`translate(${260 + index * 44} 188)`}>
            <rect x="-20" width="40" height="36" fill={ink.paper} />
            <text y="15" fontSize="11" fill={ink.black}>{'RGB'[index]}</text>
            <text y="30" fontSize="14" fontWeight="600" fill={ink.black}>{value}</text>
          </g>
        ))}
      </g>
    </>
  )
}
