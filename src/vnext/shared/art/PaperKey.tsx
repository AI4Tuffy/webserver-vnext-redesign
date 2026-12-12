import { useArtId } from './artIds'
import { reeding, shadow, tape, teeth } from './keyGeometry'
import { ink, plateInk, PrintScreens } from './printmaking'
import styles from './PaperKey.module.css'

const corner = 'M620 0H315V30H338V59H366V88H400V119H426V150H457V181H486V211H517V241H547V272H578V302H620Z'

function EngravedKey({ id }: { id: string }) {
  return (
    <g transform="translate(185 172) rotate(42)" fill={ink.black}>
      <path d={teeth} stroke={ink.black} strokeWidth="3.2" />
      <path d={teeth} fill={plateInk(id, 'fibres')} />
      <path d="M319 14V75M339 18V55M359 16V75M379 19V76M399 19V55" stroke={ink.paper} strokeWidth="1.8" />
      <path d="M64-24H139L152-18H424Q431 0 424 18H151L136 24H64Z" />
      <g stroke={ink.paper} fill="none">
        <path d="M106-14H423M145-8H424M151 11H424" strokeWidth="1.35" />
        <path d="M143-11H422M153 15H421" strokeWidth="2.6" />
        <path d="M155-3H425" strokeDasharray="1 3" strokeWidth="6" />
        <path d="M170 5H390" strokeWidth="1.2" />
      </g>
      {[98, 121, 303, 417].map((x, index) => (
        <g key={x} transform={'translate(' + x + ') scale(' + (index > 1 ? .78 : 1) + ')'}>
          <rect x="-10" y="-31" width="21" height="62" rx="7" />
          <path d="M-5-28V28M3-26V26" stroke={ink.paper} strokeWidth="1.2" />
          <path d="M-8-19H9M-7-15H9" stroke={ink.white} strokeWidth="2.7" />
        </g>
      ))}
      <circle r="74" fill="none" stroke={ink.black} strokeWidth="43" />
      <g stroke={ink.white} fill="none">
        <circle r="90" strokeWidth="1.6" />
        <circle r="86" strokeWidth="1" />
        <path d={reeding} strokeWidth="1.3" />
        <circle r="61" strokeWidth="2.2" />
        <circle r="57" strokeDasharray="3 1" />
        <path d="M-92 0A92 92 0 0 1-19-90M-86-19A88 88 0 0 1-34-80" strokeWidth="3.5" />
      </g>
      {[-90,0,90,180].map(deg => (
        <g key={deg} transform={'rotate(' + deg + ') translate(75)'}>
          <circle r="12" />
          <circle r="9" stroke={ink.paper} strokeWidth="2" />
          <path d="M0-7L4 0 0 7-4 0Z" fill={ink.white} />
        </g>
      ))}
    </g>
  )
}

export function PaperKey() {
  const id = useArtId('paper-key')
  return (
    <svg aria-hidden="true" className={styles.print} focusable="false" viewBox="0 0 620 600" preserveAspectRatio="xMidYMid slice">
      <PrintScreens id={id} />
      <defs>
        <clipPath id={id + '-front'}><path d="M0 172H320V395H620V600H0Z" /></clipPath>
        <g id={id + '-roll'}>
          <path d={tape} fill={ink.black} fillRule="evenodd" transform="translate(4 6)" opacity=".26" />
          <path d={tape} fill={ink.white} fillRule="evenodd" stroke={ink.black} strokeWidth="1.3" />
          <path d={tape} fill={plateInk(id, 'fibres')} fillRule="evenodd" />
        </g>
      </defs>
      <rect width="620" height="600" fill={ink.sage} />
      <rect width="620" height="600" fill={plateInk(id, 'screen')} opacity=".25" />
      <path d={corner} fill={ink.paper} />
      <path d={corner} fill={plateInk(id, 'ruled')} />
      <g className={styles.digits} fill={ink.red}>
        <path d="M366 30h30v29h-30ZM427 60h30v29h-30ZM486 120h30v30h-30ZM517 149h30v32h-30ZM547 119h31v31h-31Z" />
        <path d="M457 89h29v30h-29ZM547 181h31v30h-31Z" fill={ink.black} />
      </g>
      <path d={shadow} fill={ink.blue} className={styles.pixels} />
      <use className={styles.roll} href={'#' + id + '-roll'} />
      <g className={styles.key}><EngravedKey id={id} /></g>
      <g clipPath={'url(#' + id + '-front)'}>
        <use className={styles.roll} href={'#' + id + '-roll'} />
      </g>
      <rect width="620" height="600" fill={plateInk(id, 'fibres')} opacity=".58" />
    </svg>
  )
}
