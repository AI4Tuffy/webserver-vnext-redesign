import { ink, plateInk } from './printmaking'
import { dish, sky } from './reflector'
import styles from './GamePrint.module.css'

function Mount({ id }: { id: string }) {
  return (
    <g stroke={ink.black} strokeLinejoin="round">
      <path d="M151 470L189 328 213 317H246L308 464Z" fill={ink.black} />
      <path d="M177 389L197 316 221 309 239 318 271 389Z" fill={ink.paper} strokeWidth="4" />
      <path d="M237 317L257 323 301 398H269Z" fill={ink.water} strokeWidth="4" />
      <path d="M203 361H238L245 381H198Z" fill={ink.navy} />
      <path d="M191 362L163 460H137L182 334ZM227 345L265 459H287L248 345Z" fill={ink.white} strokeWidth="4" />
      <path d="M206 356L162 465M249 354L287 465" stroke={ink.ice} strokeWidth="6" />
      <path d="M166 399H275M165 411H284M166 411L256 460M278 411L186 460" stroke={ink.white} strokeWidth="4" fill="none" />
      <path d="M173 369L159 398 161 404M149 420V385H296V412H277M139 423H305" fill="none" stroke={ink.ice} strokeWidth="2.5" />
      <path d="M146 420H307V433H146Z" fill={ink.black} />
      <path d="M146 420H306M157 427H284" stroke={ink.white} strokeWidth="3" strokeDasharray="4 2" />
      <path d="M197 464V319H214V464" fill="none" stroke={ink.black} strokeWidth="6" />
      <path d="M197 464V319H214V464" fill="none" stroke={ink.white} strokeWidth="2" />
      <path d="M205 362V464" stroke={ink.white} strokeWidth="16" strokeDasharray="2 8" />
      <circle cx="223" cy="324" r="37" fill={ink.white} strokeWidth="5" />
      <circle cx="223" cy="324" r="29" fill={plateInk(id, 'cut')} strokeWidth="2" />
      <circle cx="223" cy="324" r="17" fill={ink.black} />
      <circle cx="223" cy="324" r="10" fill={ink.water} />
      <circle cx="220" cy="321" r="4" fill={ink.white} />
    </g>
  )
}

function Receiver({ id }: { id: string }) {
  return (
    <g transform="translate(293 207) rotate(31)">
      <defs>
        <clipPath id={id + '-aperture'}><ellipse rx="222" ry="74" /></clipPath>
        <clipPath id={id + '-frame'}><path d="M-222 10Q0 320 222 10Z" /></clipPath>
      </defs>
      <path d="M-206 34L-49 156H51L211 25M-139 63L30 160M138 67L-31 160" fill="none" stroke={ink.black} strokeWidth="12" />
      <path d="M-206 34L-49 156H51L211 25M-139 63L30 160M138 67L-31 160" fill="none" stroke={ink.ice} strokeWidth="4" />
      <g clipPath={'url(#' + id + '-frame)'} fill="none">
        <path d="M-226 2Q-12 7 231 1V172H-226Z" fill={ink.black} />
        <path d={dish.ribs} stroke={ink.paper} strokeWidth="2.4" />
        <path className={styles.fine} d={dish.crossbars} stroke={ink.water} strokeWidth="1.7" />
        <path d={dish.bands} stroke={ink.white} strokeWidth="1.4" />
      </g>
      <path d="M-222 10Q0 320 222 10" stroke={ink.paper} fill="none" strokeWidth="2.5" />
      <ellipse cy="12" rx="222" ry="74" stroke={ink.black} fill={ink.navy} strokeWidth="5" />
      <ellipse cy="12" rx="222" ry="74" stroke={ink.ice} fill="none" strokeWidth="2" />
      <path d={dish.skirt} fill="none" stroke={ink.white} strokeWidth="1.9" />
      <g clipPath={'url(#' + id + '-aperture)'}>
        <rect x="-222" y="-74" width="444" height="148" fill={ink.white} />
        <path d="M-229 3Q-189-80 18-77L223-62V69L113 85Q-121 87-205 8Z" fill={ink.paper} />
        <path d="M-233-44Q-26-117 176-58Q51-65-22 82H-230Z" fill={ink.ice} />
        <path d="M-224 8Q-201-83 64-82Q-89-61-141 61L-240 34Z" fill={plateInk(id, 'cut')} />
        <path d={dish.mesh} className={styles.fine} fill="none" stroke={ink.navy} strokeWidth=".8" opacity=".58" />
        <path className={styles.panels} d={dish.panels} fill="none" stroke={ink.black} strokeWidth="1.3" />
        <path d="M-83-68L-6-110 89-67M-157 44L0-113 160 45" fill="none" stroke={ink.navy} strokeWidth="3" />
        <path d="M17 80L0-118 121-65" fill="none" stroke={ink.black} strokeWidth="2" strokeDasharray="4 2" />
      </g>
      <path d={dish.frame} stroke={ink.black} strokeWidth="9" fill="none" />
      <path d={dish.frame} stroke={ink.white} strokeWidth="5" fill="none" />
      <path d={dish.bolts} className={styles.fine} fill="none" stroke={ink.navy} strokeWidth="2.4" strokeLinecap="round" />
      <g strokeLinejoin="round">
        <path d="M-157 51L0-124 160 51M-218-14L0-124 208-23" fill="none" stroke={ink.black} strokeWidth="6" />
        <path d="M-157 51L0-124 160 51M-218-14L0-124 208-23" fill="none" stroke={ink.white} strokeWidth="2" />
        <path d="M-155 54L-11-129M161 53L10-129" stroke={ink.black} strokeWidth="2.2" />
        <path d="M-15-108V-131H-8V-144H9V-131H15V-108Z" fill={ink.white} stroke={ink.black} strokeWidth="3" />
        <path d="M-18-107H18L10-98H-9Z" fill={ink.black} />
        <path d="M-13-128H14M-12-122H15M-12-116H15" stroke={ink.navy} strokeWidth="3" />
        <circle className={styles.beacon} cy="-144" r="7.5" fill={ink.red} stroke={ink.white} strokeWidth="2.5" />
      </g>
    </g>
  )
}

const bracket = 'M786 54H699V102H786M786 150H699V198H786M786 246H699V294H786M786 342H699V390H786M699 78H622V174H699M699 270H622V366H699M622 126H546V318H622'
const relay = 'M546 222C445 222 493 21 367 84'

/** 八路信号逐轮汇合。天线的焦点恰好是最后一个节点。 */
export function Observatory({ id, seed }: { id: string; seed: number }) {
  const winner = Math.floor(seed / 3) % 8
  const path = 'M786 ' + (54 + 48 * winner) + 'H699V' + (78 + Math.floor(winner / 2) * 96) +
    'H622V' + (126 + Math.floor(winner / 4) * 192) + 'H546V222' + relay.slice(relay.indexOf('C'))
  return (
    <>
      <rect width="820" height="456" fill={ink.navy} />
      <g stroke={ink.white} strokeLinecap="round" fill="none">
        <path className={styles.fine} d={sky.dust} strokeWidth="1.2" opacity=".53" />
        <path className={styles.fine} d={sky.stars} strokeWidth="2.1" opacity=".82" />
        {sky.glints.map(([x,y]) => <path key={x} d={'M' + x + ' ' + y + 'm-7 0h14m-7-7v14'} strokeWidth="2" />)}
        <ellipse cx="365" cy="161" rx="532" ry="212" transform="rotate(-18 365 161)" strokeWidth="1.3" opacity=".6" />
        <ellipse className={styles.fine} cx="365" cy="161" rx="532" ry="203" transform="rotate(-18 365 161)" strokeDasharray="2 8" />
      </g>
      <circle cx="619" cy="226" r="159" fill={ink.red} />
      <circle cx="622" cy="225" r="159" className={styles.fine} fill={plateInk(id, 'screen')} opacity=".78" />
      <path d="M514 345A159 159 0 0 0 693 85Q803 280 514 345Z" fill={ink.black} opacity=".24" />
      <g fill="none" strokeLinejoin="round">
        <path d={bracket + relay} stroke={ink.black} strokeWidth="5" opacity=".6" />
        <path d={bracket + relay} stroke={ink.white} strokeWidth="2.2" />
        <path d={path} className={styles.signal} pathLength="1" stroke={ink.gold} strokeWidth="6" />
      </g>
      {[54,102,150,198,246,294,342,390].map((y,i) => <circle key={y} cx="786" cy={y} r="5" fill={i === winner ? ink.gold : ink.white} />)}
      <g fill={ink.black} stroke={ink.white} strokeWidth="2.5">
        {[78,174,270,366].map(y => <circle key={y} cx="699" cy={y} r="5" />)}
        {[126,318].map(y => <circle key={y} cx="622" cy={y} r="6" />)}
        <circle cx="546" cy="222" r="10" stroke={ink.gold} strokeWidth="4" />
      </g>
      <Mount id={id} />
      <Receiver id={id} />
      <circle cx="367" cy="84" r="18" stroke={ink.gold} strokeWidth="2" fill="none" className={styles.echo} />
      <rect width="820" height="456" className={styles.fine} fill={plateInk(id, 'fibres')} opacity=".27" />
    </>
  )
}
