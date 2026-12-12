import { memo } from 'react'
import { useArtId } from '../../shared/art/artIds'
import { ink, plateInk, PrintScreens } from '../../shared/art/printmaking'
import styles from './UserProfilePage.module.css'

const palettes = [
  [ink.navy, ink.ice],
  [ink.iris, ink.rose],
  [ink.sage, ink.navy],
  [ink.gold, ink.black],
] as const

/** 藏书票上的扭索纹。用公开名选择套印色与花瓣数，换主题不改变走线。 */
export const ProfileJournalArt = memo(function ProfileJournalArt({ name = '' }: { name?: string }) {
  const id = useArtId('journal')
  const code = Array.from(name).reduce((n, c) => (n * 31 + (c.codePointAt(0) ?? 0)) >>> 0, 0)
  const [stock, inkLine] = palettes[code % palettes.length]
  const count = 11 + (code % 8)
  return (
    <svg
      className={styles.journal}
      role="img"
      aria-label="个人档案藏书票，交错的弧线围出一枚圆形印记"
      focusable="false"
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
    >
      <PrintScreens id={id} />
      <defs>
        <g id={id + '-petal'} fill="none" stroke={inkLine} strokeWidth="1.75">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <ellipse key={i} cx={132 + i * 3} rx={181 - i * 6} ry={45 + i * 6} transform={'rotate(' + i * 1.4 + ')'} />
          ))}
        </g>
      </defs>
      <rect width="640" height="400" fill={stock} />
      <g transform="translate(320 200)">
        <g className={styles.lace}>
          {Array.from({ length: count }, (_, i) => (
            <use key={i} href={'#' + id + '-petal'} transform={'rotate(' + (i * 360 / count) + ')'} />
          ))}
        </g>
        <circle r="131" fill={stock} stroke={inkLine} strokeWidth="2.5" />
        <circle r="123" stroke={inkLine} strokeWidth="6" strokeDasharray="2.2 4" fill="none" />
        <circle r="114" fill={ink.paper} />
        <circle r="108" fill="none" stroke={ink.black} strokeWidth="1.8" />
      </g>
      <rect width="640" height="400" fill={plateInk(id, 'fibres')} opacity=".38" />
    </svg>
  )
})
